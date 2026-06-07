// Định nghĩa vùng giới hạn tọa độ của ảnh flycam (tính bằng độ - Degrees)
const flycamCoords = [
  106.61304217712639,  // minx (Tây)
  10.757068974963989,  // miny (Nam)
  106.61482632935883,  // maxx (Đông) - Cập nhật theo file TIF
  10.758956070662487   // maxy (Bắc) - Cập nhật theo file TIF
];

// 1. Khởi tạo đối tượng Cesium Viewer
const viewer = new Cesium.Viewer("cesiumContainer", {
  baseLayerPicker: false,      // Tắt bộ chọn bản đồ gốc để tự thiết kế bộ chọn riêng
  geocoder: false,             // Tắt thanh tìm kiếm địa chỉ
  navigationHelpButton: false, // Tắt nút trợ giúp điều hướng
  homeButton: false,           // Tắt nút Home quay lại vị trí mặc định toàn cầu
  sceneModePicker: false,      // Tắt nút chọn chế độ 2D/3D
  timeline: false,             // Tắt dòng thời gian bên dưới
  animation: false,            // Tắt đồng hồ quay bên trái
  infoBox: false,              // Tắt bảng hiển thị thông tin thực thể mặc định
  selectionIndicator: false    // Tắt vòng tròn chỉ báo lựa chọn thực thể
});

// Cho camera bay tới vị trí khu đất ngay lập tức khi load trang
const rectangle = Cesium.Rectangle.fromDegrees(
  flycamCoords[0],
  flycamCoords[1],
  flycamCoords[2],
  flycamCoords[3]
);
viewer.camera.flyTo({
  destination: rectangle,
  duration: 3.0 // thời gian bay 3 giây
});

// 2. Khởi tạo các module quản lý
const mapManager = new MapManager(viewer, "../anh", flycamCoords);
const measureTool = new MeasureTool(viewer);
const elevationTool = new ElevationTool(viewer);

// 3. Lắng nghe và kết nối các sự kiện tương tác trên Giao diện UI
document.addEventListener("DOMContentLoaded", () => {
  
  // ==========================================
  // XỬ LÝ THANH CÔNG CỤ BÊN TRÁI (LEFT TOOLBAR)
  // ==========================================

  // Nút: Bay về vùng Flycam (Định vị)
  const btnLocate = document.getElementById("btnLocate");
  if (btnLocate) {
    btnLocate.addEventListener("click", () => {
      viewer.camera.flyTo({
        destination: rectangle,
        duration: 2.0
      });
    });
  }

  // Nút: Toggle ẩn hiện Popup Menu (Phễu)
  const btnFilter = document.getElementById("btnFilter");
  const gisPopupMenu = document.getElementById("gisPopupMenu");
  if (btnFilter && gisPopupMenu) {
    btnFilter.addEventListener("click", (e) => {
      e.stopPropagation();
      btnFilter.classList.toggle("active");
      gisPopupMenu.classList.toggle("active");
    });

    // Ẩn menu khi click ra ngoài vùng menu và nút lọc
    document.addEventListener("click", (e) => {
      if (!gisPopupMenu.contains(e.target) && e.target !== btnFilter && !btnFilter.contains(e.target)) {
        gisPopupMenu.classList.remove("active");
        btnFilter.classList.remove("active");
      }
    });
  }

  // Checkbox Tổng: Bật/Tắt tất cả các lớp dữ liệu phủ
  const toggleAllLayers = document.getElementById("toggleAllLayers");
  const layerCheckboxes = [
    document.getElementById("toggleFlycam"),
    document.getElementById("toggleBoundary"),
    document.getElementById("toggleElevation")
  ];
  
  if (toggleAllLayers) {
    toggleAllLayers.addEventListener("change", (e) => {
      const isChecked = e.target.checked;
      layerCheckboxes.forEach(cb => {
        if (cb && cb.checked !== isChecked) {
          cb.checked = isChecked;
          // Kích hoạt sự kiện change thủ công cho từng checkbox con
          cb.dispatchEvent(new Event("change"));
        }
      });
    });
  }

  // Checkbox Con: Bật/Tắt ảnh Flycam
  const toggleFlycam = document.getElementById("toggleFlycam");
  if (toggleFlycam) {
    toggleFlycam.addEventListener("change", (e) => {
      mapManager.setFlycamVisible(e.target.checked);
      checkAllLayersState();
    });
  }

  // Checkbox Con: Bật/Tắt viền ranh giới ảnh flycam
  const toggleBoundary = document.getElementById("toggleBoundary");
  if (toggleBoundary) {
    toggleBoundary.addEventListener("change", (e) => {
      mapManager.setBoundaryVisible(e.target.checked);
      checkAllLayersState();
    });
  }

  // Checkbox Con: Bật/Tắt Điểm độ cao (DEM)
  const toggleElevation = document.getElementById("toggleElevation");
  if (toggleElevation) {
    toggleElevation.addEventListener("change", (e) => {
      elevationTool.setVisible(e.target.checked);
      checkAllLayersState();
    });
  }

  // Hàm tự động cập nhật trạng thái của checkbox Tổng dựa trên các checkbox con
  function checkAllLayersState() {
    if (!toggleAllLayers) return;
    const allChecked = layerCheckboxes.every(cb => cb && cb.checked);
    const someChecked = layerCheckboxes.some(cb => cb && cb.checked);
    
    toggleAllLayers.checked = allChecked;
    toggleAllLayers.indeterminate = someChecked && !allChecked;
  }

  // Radio Buttons: Thay đổi bản đồ nền (Vệ tinh / Đường phố)
  const baseMapRadios = document.getElementsByName("baseMapRadio");
  baseMapRadios.forEach(radio => {
    radio.addEventListener("change", (e) => {
      if (e.target.checked) {
        mapManager.setBaseMap(e.target.value);
      }
    });
  });

  // ==========================================
  // XỬ LÝ THANH CÔNG CỤ BÊN PHẢI (RIGHT TOOLBAR)
  // ==========================================

  // Nút: Bật/Tắt Toàn Màn Hình (Full Screen)
  const btnFullScreen = document.getElementById("btnFullScreen");
  if (btnFullScreen) {
    btnFullScreen.addEventListener("click", () => {
      if (!document.fullscreenElement) {
        document.documentElement.requestFullscreen().then(() => {
          btnFullScreen.classList.add("active");
        }).catch(err => {
          console.error(`Không thể bật chế độ toàn màn hình: ${err.message}`);
        });
      } else {
        document.exitFullscreen().then(() => {
          btnFullScreen.classList.remove("active");
        });
      }
    });
    
    // Theo dõi thay đổi fullscreen từ hệ thống để đồng bộ class css active
    document.addEventListener("fullscreenchange", () => {
      if (document.fullscreenElement) {
        btnFullScreen.classList.add("active");
      } else {
        btnFullScreen.classList.remove("active");
      }
    });
  }

  // Nút: Zoom In (Phóng to)
  const btnZoomIn = document.getElementById("btnZoomIn");
  if (btnZoomIn) {
    btnZoomIn.addEventListener("click", () => {
      const cameraHeight = viewer.camera.positionCartographic.height;
      viewer.camera.zoomIn(cameraHeight * 0.25);
    });
  }

  // Nút: Zoom Out (Thu nhỏ)
  const btnZoomOut = document.getElementById("btnZoomOut");
  if (btnZoomOut) {
    btnZoomOut.addEventListener("click", () => {
      const cameraHeight = viewer.camera.positionCartographic.height;
      viewer.camera.zoomOut(cameraHeight * 0.25);
    });
  }

  // Nút: Đo khoảng cách
  const btnDistance = document.getElementById("btnDistance");
  const btnFinishMeasure = document.getElementById("btnFinishMeasure");
  
  if (btnDistance) {
    btnDistance.addEventListener("click", () => {
      if (btnDistance.classList.contains("active")) {
        // Nếu đang active thì hủy chế độ đo
        resetActiveMeasureButtons();
        measureTool.clearDistance(); // Hủy đường vẽ dở dang
        if (btnFinishMeasure) btnFinishMeasure.style.display = "none";
      } else {
        resetActiveMeasureButtons();
        btnDistance.classList.add("active");
        measureTool.activate("distance");
        if (btnFinishMeasure) btnFinishMeasure.style.display = "block";
      }
    });
  }

  // Nút: Đo diện tích
  const btnArea = document.getElementById("btnArea");
  if (btnArea) {
    btnArea.addEventListener("click", () => {
      if (btnArea.classList.contains("active")) {
        resetActiveMeasureButtons();
        measureTool.clearArea();
        if (btnFinishMeasure) btnFinishMeasure.style.display = "none";
      } else {
        resetActiveMeasureButtons();
        btnArea.classList.add("active");
        measureTool.activate("area");
        if (btnFinishMeasure) btnFinishMeasure.style.display = "block";
      }
    });
  }

  // Nút: Xóa tất cả dữ liệu đo đạc (Gộp chung)
  const btnClearMeasure = document.getElementById("btnClearMeasure");
  if (btnClearMeasure) {
    btnClearMeasure.addEventListener("click", () => {
      measureTool.clearDistance();
      measureTool.clearArea();
      resetActiveMeasureButtons();
      if (btnFinishMeasure) btnFinishMeasure.style.display = "none";
    });
  }

  // Nút: Chốt hình (Hoàn thành đo đạc)
  if (btnFinishMeasure) {
    btnFinishMeasure.addEventListener("click", () => {
      measureTool.finishMeasurement();
      resetActiveMeasureButtons();
      btnFinishMeasure.style.display = "none";
    });
  }
});

/**
 * Đặt lại trạng thái active của các nút đo đạc trên giao diện
 */
function resetActiveMeasureButtons() {
  document.getElementById("btnDistance")?.classList.remove("active");
  document.getElementById("btnArea")?.classList.remove("active");
}
