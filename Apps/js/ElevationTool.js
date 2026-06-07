/**
 * Module quản lý hiển thị các điểm đo độ cao thật trích xuất từ DEM b.tif trên bản đồ CesiumJS
 * Tự động hiển thị/ẩn theo mức zoom và hiển thị popup bám theo marker khi click.
 */
class ElevationTool {
  constructor(viewer) {
    this.viewer = viewer;
    this.entities = [];
    this.selectedEntity = null;
    this.visible = false;
    this.userVisible = true; // Trạng thái bật/tắt từ công tắc UI (mặc định là bật)
    this.zoomThreshold = 1000; // Nâng ngưỡng hiển thị khi độ cao camera dưới 1000m
    this.pointsData = [];
    
    // Khởi tạo các phần tử DOM của popup
    this.initPopupDOM();
    
    // Tải dữ liệu thật trích xuất từ file DEM b.tif
    this.loadElevationData();
  }

  /**
   * Tải dữ liệu độ cao từ file JSON thực tế
   */
  async loadElevationData() {
    try {
      // Đường dẫn đúng đến file nằm cùng thư mục con với HelloWorld.html
      const response = await fetch("./SampleData/elevation_points.json");
      if (!response.ok) {
        throw new Error("Không thể tải file elevation_points.json");
      }
      this.pointsData = await response.json();
      console.log(`Đã tải thành công ${this.pointsData.length} điểm độ cao thật vào bản đồ.`);
      
      // Tạo các thực thể (entities) trên bản đồ
      this.createElevationEntities();
      
      // Thiết lập lắng nghe camera và click tương tác
      this.setupListeners();
      
      // Cập nhật trạng thái hiển thị ban đầu
      this.updateVisibility();
    } catch (err) {
      console.error("Lỗi khi nạp dữ liệu độ cao thật:", err);
    }
  }

  /**
   * Tạo cấu trúc HTML cho popup hiển thị thông tin độ cao
   */
  initPopupDOM() {
    if (document.getElementById("elevationPopup")) return;
    
    const popupHtml = `
      <div id="elevationPopup" class="elevation-popup">
        <div class="popup-close" id="popupCloseBtn">&times;</div>
        <div class="popup-title">Điểm đo độ cao (ID: <span id="popupPointId">-</span>)</div>
        <div class="popup-body">
          <div class="popup-row">
            <span class="popup-label">Cao độ:</span>
            <span class="popup-value" id="popupPointElevation">-</span>
          </div>
          <div class="popup-row">
            <span class="popup-label">Tọa độ GPS:</span>
            <span class="popup-value" id="popupPointGps">-</span>
          </div>
        </div>
        <div class="popup-actions">
          <button class="btn-popup-action btn-popup-edit" id="popupEditBtn">Chỉnh sửa</button>
          <button class="btn-popup-action btn-popup-delete" id="popupDeleteBtn">Xóa</button>
        </div>
      </div>
    `;
    
    const div = document.createElement("div");
    div.innerHTML = popupHtml.trim();
    document.body.appendChild(div.firstChild);
    
    // Lắng nghe sự kiện đóng popup
    document.getElementById("popupCloseBtn").addEventListener("click", () => {
      this.hidePopup();
    });
    
    // Gắn sự kiện click demo cho nút Chỉnh sửa và Xóa
    document.getElementById("popupEditBtn").addEventListener("click", () => {
      alert("Tính năng Chỉnh sửa điểm đo độ cao (Demo)");
    });
    
    document.getElementById("popupDeleteBtn").addEventListener("click", () => {
      alert("Tính năng Xóa điểm đo độ cao (Demo)");
    });
    
    this.popupElement = document.getElementById("elevationPopup");
  }

  /**
   * Vẽ hình ảnh marker ghim bong bóng màu cam chứa số bằng HTML5 Canvas
   */
  createMarkerImage(text) {
    const canvas = document.createElement("canvas");
    canvas.width = 48;
    canvas.height = 48;
    const ctx = canvas.getContext("2d");
    
    // Vẽ bóng mờ phía dưới ghim
    ctx.shadowColor = "rgba(0, 0, 0, 0.4)";
    ctx.shadowBlur = 6;
    ctx.shadowOffsetY = 4;
    
    // Vẽ bong bóng ghim màu cam
    ctx.beginPath();
    ctx.arc(24, 18, 13, 0, 2 * Math.PI);
    ctx.fillStyle = "#F05A28"; // Màu cam chuẩn giống ảnh mẫu
    ctx.fill();
    
    // Vẽ mũi nhọn phía dưới bong bóng
    ctx.shadowColor = "transparent"; // Tắt shadow để vẽ mũi nhọn sắc nét
    ctx.beginPath();
    ctx.moveTo(15, 25);
    ctx.lineTo(24, 39);
    ctx.lineTo(33, 25);
    ctx.closePath();
    ctx.fillStyle = "#F05A28";
    ctx.fill();
    
    // Vẽ viền trắng xung quanh vòng tròn
    ctx.beginPath();
    ctx.arc(24, 18, 13, 0, 2 * Math.PI);
    ctx.strokeStyle = "#FFFFFF";
    ctx.lineWidth = 1.8;
    ctx.stroke();

    // Vẽ chữ số ID màu trắng ở giữa bong bóng
    ctx.fillStyle = "#FFFFFF";
    ctx.font = "bold 11px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text, 24, 18);
    
    return canvas.toDataURL();
  }

  /**
   * Tạo các entity điểm đo độ cao thật trên bản đồ
   */
  createElevationEntities() {
    this.pointsData.forEach(point => {
      const position = Cesium.Cartesian3.fromDegrees(point.lon, point.lat, 0);
      const markerImage = this.createMarkerImage(point.id.toString());
      
      const entity = this.viewer.entities.add({
        position: position,
        billboard: {
          image: markerImage,
          verticalOrigin: Cesium.VerticalOrigin.BOTTOM,
          width: 38,
          height: 38,
          disableDepthTestDistance: Number.POSITIVE_INFINITY // Đảm bảo marker luôn nổi trên địa hình/ảnh flycam
        },
        properties: {
          isElevationPoint: true,
          pointId: point.id,
          elevation: point.elevation,
          lon: point.lon,
          lat: point.lat
        },
        show: false // Mặc định ẩn, sẽ được hiển thị khi chạy updateVisibility()
      });
      
      this.entities.push(entity);
    });
  }

  /**
   * Thiết lập các bộ lắng nghe sự kiện
   */
  setupListeners() {
    this.viewer.camera.percentageChanged = 0.01;
    
    this.viewer.camera.changed.addEventListener(() => {
      this.updateVisibility();
    });
    
    // Lắng nghe sự kiện click chuột trái trên bản đồ để chọn điểm
    const handler = new Cesium.ScreenSpaceEventHandler(this.viewer.scene.canvas);
    handler.setInputAction(click => {
      const pickedObject = this.viewer.scene.pick(click.position);
      
      if (Cesium.defined(pickedObject) && pickedObject.id && pickedObject.id.properties && pickedObject.id.properties.isElevationPoint) {
        const entity = pickedObject.id;
        this.selectPoint(entity);
      } else {
        this.hidePopup();
      }
    }, Cesium.ScreenSpaceEventType.LEFT_CLICK);
    
    // Lắng nghe sự kiện render khung hình để cập nhật vị trí popup bám theo marker 3D
    this.viewer.scene.postRender.addEventListener(() => {
      this.updatePopupPosition();
    });
  }

  /**
   * Phương thức điều khiển bật/tắt lớp điểm độ cao từ nút gạt UI
   */
  setVisible(visible) {
    this.userVisible = visible;
    this.updateVisibility();
  }

  /**
   * Cập nhật trạng thái ẩn/hiện của các marker dựa trên độ cao camera (zoom) và công tắc UI
   */
  updateVisibility() {
    const cameraHeight = this.viewer.camera.positionCartographic.height;
    const isZoomIn = cameraHeight <= this.zoomThreshold;
    const shouldShow = this.userVisible && isZoomIn;
    
    if (shouldShow !== this.visible) {
      this.visible = shouldShow;
      this.entities.forEach(entity => {
        entity.show = shouldShow;
      });
      
      if (!shouldShow) {
        this.hidePopup();
      }
    }
  }

  /**
   * Chọn một điểm đo độ cao và hiển thị popup thông tin
   */
  selectPoint(entity) {
    this.selectedEntity = entity;
    const props = entity.properties;
    
    // Cập nhật thông tin lên popup HTML
    document.getElementById("popupPointId").innerText = props.pointId.getValue();
    document.getElementById("popupPointElevation").innerText = `${props.elevation.getValue().toFixed(2)} m`;
    
    const latDMS = this.decToDMS(props.lat.getValue(), true);
    const lonDMS = this.decToDMS(props.lon.getValue(), false);
    document.getElementById("popupPointGps").innerText = `${latDMS} ${lonDMS}`;
    
    this.popupElement.style.display = "block";
    this.updatePopupPosition();
  }

  /**
   * Ẩn bảng popup nổi
   */
  hidePopup() {
    this.selectedEntity = null;
    if (this.popupElement) {
      this.popupElement.style.display = "none";
    }
  }

  /**
   * Cập nhật tọa độ màn hình (2D Pixel) của popup dựa vào vị trí 3D của Entity
   */
  updatePopupPosition() {
    if (!this.selectedEntity || this.popupElement.style.display === "none") return;
    
    const position = this.selectedEntity.position.getValue(this.viewer.clock.currentTime);
    if (!position) return;
    
    const canvasPosition = this.viewer.scene.cartesianToCanvasCoordinates(position, new Cesium.Cartesian2());
    if (Cesium.defined(canvasPosition)) {
      this.popupElement.style.left = `${canvasPosition.x - this.popupElement.offsetWidth / 2}px`;
      this.popupElement.style.top = `${canvasPosition.y - this.popupElement.offsetHeight - 45}px`;
    } else {
      this.popupElement.style.display = "none";
    }
  }

  /**
   * Hàm chuyển đổi tọa độ thập phân sang Độ-Phút-Giây (DMS)
   */
  decToDMS(val, isLat) {
    const absolute = Math.abs(val);
    const degrees = Math.floor(absolute);
    const minutesNotTruncated = (absolute - degrees) * 60;
    const minutes = Math.floor(minutesNotTruncated);
    const seconds = Math.floor((minutesNotTruncated - minutes) * 60);
    
    const direction = isLat ? (val >= 0 ? "N" : "S") : (val >= 0 ? "E" : "W");
    
    return `${degrees}° ${minutes}' ${seconds < 10 ? '0' : ''}${seconds}" ${direction}`;
  }
}
