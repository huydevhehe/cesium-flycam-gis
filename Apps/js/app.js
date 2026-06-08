// Cấu hình các dự án GIS trong hệ thống bản đồ
const projectsConfig = {
  "TruongTieuhoc-BTD": {
    name: "TruongTieuhoc-BTD",
    title: "Trường Tiểu học BTD",
    flycamUrl: "../anh/TruongTieuhoc-BTD",
    boundaryCoords: [106.6125058, 10.7567460, 106.6148263, 10.7589560],
    elevationJson: "./SampleData/TruongTieuhoc-BTD_elevation.json"
  },
  "Duong4KDC_ThangLong_VuonTre": {
    name: "Duong4KDC_ThangLong_VuonTre",
    title: "Thăng Long - Vườn Trẻ",
    flycamUrl: "../anh/Duong4KDC_ThangLong_VuonTre",
    boundaryCoords: [106.6058338, 10.7545718, 106.6080528, 10.7567436],
    elevationJson: "./SampleData/Duong4KDC_ThangLong_VuonTre_elevation.json"
  },
  "NhaXuong_CCHaiThanh": {
    name: "NhaXuong_CCHaiThanh",
    title: "Nhà xưởng Hải Thanh",
    flycamUrl: "../anh/NhaXuong_CCHaiThanh",
    boundaryCoords: [106.6023575, 10.7382527, 106.6058542, 10.7419499],
    elevationJson: "./SampleData/NhaXuong_CCHaiThanh_elevation.json"
  }
};

// 1. Khởi tạo đối tượng Cesium Viewer
const viewer = new Cesium.Viewer("cesiumContainer", {
  baseLayerPicker: false,      // Tắt bộ chọn bản đồ gốc để tự thiết kế bộ chọn riêng
  geocoder: false,             // Tắt thanh tìm kiếm địa chỉ
  navigationHelpButton: false, // Tắt nút trợ giúp điều hướng
  homeButton: false,           // Tắt nút Home
  sceneModePicker: false,      // Tắt nút chọn chế độ 2D/3D
  timeline: false,             // Tắt dòng thời gian
  animation: false,            // Tắt đồng hồ quay
  infoBox: false,              // Tắt bảng hiển thị thông tin thực thể mặc định
  selectionIndicator: false,   // Tắt vòng tròn chỉ báo lựa chọn thực thể
  creditContainer: document.createElement("div") // Ẩn dòng chữ nguồn và logo Cesium mặc định
});

// Cho camera bay tới vị trí dự án đầu tiên (Trường Tiểu học BTD) khi load trang
const defaultProject = projectsConfig["TruongTieuhoc-BTD"];
const defaultRect = Cesium.Rectangle.fromDegrees(
  defaultProject.boundaryCoords[0],
  defaultProject.boundaryCoords[1],
  defaultProject.boundaryCoords[2],
  defaultProject.boundaryCoords[3]
);
viewer.camera.flyTo({
  destination: defaultRect,
  duration: 3.0
});

// 2. Khởi tạo các module quản lý bản đồ
const mapManager = new MapManager(viewer, projectsConfig);
const measureTool = new MeasureTool(viewer);
const elevationTool = new ElevationTool(viewer);

// Nạp dữ liệu điểm độ cao thực tế (DEM) cho từng dự án
for (const key in projectsConfig) {
  elevationTool.addProject(key, projectsConfig[key].elevationJson);
}

// 3. Lắng nghe và kết nối các sự kiện tương tác trên Giao diện UI
document.addEventListener("DOMContentLoaded", () => {
  
  // ==========================================
  // XỬ LÝ THANH CÔNG CỤ BÊN TRÁI (LEFT TOOLBAR)
  // ==========================================

  // Nút: Bay về dự án mặc định (Định vị)
  const btnLocate = document.getElementById("btnLocate");
  if (btnLocate) {
    btnLocate.addEventListener("click", () => {
      viewer.camera.flyTo({
        destination: defaultRect,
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

  // Gắn sự kiện click vào tên dự án để bay camera (Fly To) về dự án đó
  document.querySelectorAll(".project-info-click").forEach(infoDiv => {
    infoDiv.addEventListener("click", (e) => {
      e.stopPropagation();
      const projKey = infoDiv.getAttribute("data-project");
      mapManager.flyToProject(projKey);
    });
  });

  // Gắn sự kiện click vào nút mũi tên tam giác để đóng/mở (toggle) danh sách lớp dữ liệu con
  document.querySelectorAll(".project-toggle-btn").forEach(btn => {
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      const group = btn.closest(".project-group");
      if (group) {
        group.classList.toggle("collapsed");
      }
    });
  });

  // Lắng nghe sự kiện thay đổi của các checkbox cho từng dự án độc lập
  for (const projKey in projectsConfig) {
    // Checkbox Ảnh Flycam
    const flycamCb = document.getElementById(`flycam_${projKey}`);
    if (flycamCb) {
      flycamCb.addEventListener("change", (e) => {
        mapManager.setFlycamVisible(projKey, e.target.checked);
      });
    }

    // Checkbox Viền ranh giới
    const boundaryCb = document.getElementById(`boundary_${projKey}`);
    if (boundaryCb) {
      boundaryCb.addEventListener("change", (e) => {
        mapManager.setBoundaryVisible(projKey, e.target.checked);
      });
    }

    // Checkbox Điểm độ cao (DEM)
    const elevationCb = document.getElementById(`elevation_${projKey}`);
    if (elevationCb) {
      elevationCb.addEventListener("change", (e) => {
        elevationTool.setVisible(projKey, e.target.checked);
      });
    }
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
