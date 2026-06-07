// Định nghĩa vùng giới hạn tọa độ của ảnh flycam (tính bằng độ - Degrees)
const flycamCoords = [
  106.61304217712639,  // minx (Tây)
  10.757068974963989,  // miny (Nam)
  106.61439022727713,  // maxx (Đông)
  10.758445015593994   // maxy (Bắc)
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
  
  // Nút gạt: Bật/Tắt ảnh Flycam
  const toggleFlycam = document.getElementById("toggleFlycam");
  if (toggleFlycam) {
    toggleFlycam.addEventListener("change", (e) => {
      mapManager.setFlycamVisible(e.target.checked);
    });
  }

  // Nút gạt: Bật/Tắt viền ranh giới ảnh flycam
  const toggleBoundary = document.getElementById("toggleBoundary");
  if (toggleBoundary) {
    toggleBoundary.addEventListener("change", (e) => {
      mapManager.setBoundaryVisible(e.target.checked);
    });
  }

  // Nút gạt: Bật/Tắt Điểm độ cao (DEM)
  const toggleElevation = document.getElementById("toggleElevation");
  if (toggleElevation) {
    toggleElevation.addEventListener("change", (e) => {
      elevationTool.setVisible(e.target.checked);
    });
  }

  // Dropdown: Thay đổi bản đồ nền (Vệ tinh / Đường phố)
  const baseMapSelect = document.getElementById("baseMapSelect");
  if (baseMapSelect) {
    baseMapSelect.addEventListener("change", (e) => {
      mapManager.setBaseMap(e.target.value);
    });
  }

  // Nút bấm: Đo khoảng cách
  const btnDistance = document.getElementById("btnDistance");
  if (btnDistance) {
    btnDistance.addEventListener("click", () => {
      // Hủy chế độ đo cũ nếu có và active nút tương ứng
      resetActiveMeasureButtons();
      btnDistance.classList.add("active");
      measureTool.activate("distance");
    });
  }

  // Nút bấm: Đo diện tích
  const btnArea = document.getElementById("btnArea");
  if (btnArea) {
    btnArea.addEventListener("click", () => {
      resetActiveMeasureButtons();
      btnArea.classList.add("active");
      measureTool.activate("area");
    });
  }

  // Nút bấm: Xóa khoảng cách
  const btnClearDistance = document.getElementById("btnClearDistance");
  if (btnClearDistance) {
    btnClearDistance.addEventListener("click", () => {
      measureTool.clearDistance();
    });
  }

  // Nút bấm: Xóa diện tích
  const btnClearArea = document.getElementById("btnClearArea");
  if (btnClearArea) {
    btnClearArea.addEventListener("click", () => {
      measureTool.clearArea();
    });
  }

  // Nút bấm: Chốt hình (Hoàn thành đo)
  const btnFinishMeasure = document.getElementById("btnFinishMeasure");
  if (btnFinishMeasure) {
    btnFinishMeasure.addEventListener("click", () => {
      measureTool.finishMeasurement();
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
