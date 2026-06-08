/**
 * Quản lý các lớp bản đồ, ảnh flycam, viền ranh giới và base maps cho nhiều dự án GIS
 */
class MapManager {
  /**
   * @param {Cesium.Viewer} viewer Đối tượng Cesium Viewer
   * @param {Object} projectsConfig Cấu hình thông tin của các dự án
   */
  constructor(viewer, projectsConfig) {
    this.viewer = viewer;
    this.projectsConfig = projectsConfig;
    this.projects = {};
    this.osmLayer = null;

    this.initLayers();
  }

  /**
   * Khởi tạo các lớp bản đồ, ảnh flycam và viền ranh giới của tất cả dự án
   */
  async initLayers() {
    // 1. Tạo lớp nền Raster (OpenStreetMap) ở chế độ ẩn mặc định
    try {
      this.osmLayer = this.viewer.imageryLayers.addImageryProvider(
        new Cesium.OpenStreetMapImageryProvider({
          url: "https://a.tile.openstreetmap.org/"
        })
      );
      this.osmLayer.show = false;
    } catch (e) {
      console.error("Lỗi khởi tạo OpenStreetMap layer:", e);
    }

    // 2. Khởi tạo dữ liệu hình ảnh & ranh giới cho từng dự án
    for (const key in this.projectsConfig) {
      const config = this.projectsConfig[key];
      this.projects[key] = {
        flycamLayer: null,
        boundaryEntity: null
      };

      // Tạo đường viền đỏ ranh giới bao quanh dự án
      if (config.boundaryCoords) {
        const rectangle = Cesium.Rectangle.fromDegrees(
          config.boundaryCoords[0],
          config.boundaryCoords[1],
          config.boundaryCoords[2],
          config.boundaryCoords[3]
        );

        this.projects[key].boundaryEntity = this.viewer.entities.add({
          name: `Ranh giới ${config.title}`,
          rectangle: {
            coordinates: rectangle,
            fill: false,
            outline: true,
            outlineColor: Cesium.Color.RED,
            outlineWidth: 2.5
          },
          show: true // Mặc định hiển thị viền ranh giới
        });
      }

      // Nạp ảnh flycam từ thư mục TMS của từng dự án
      if (config.flycamUrl) {
        try {
          const tmsProvider = await Cesium.TileMapServiceImageryProvider.fromUrl(config.flycamUrl);
          const layer = this.viewer.imageryLayers.addImageryProvider(tmsProvider);
          layer.show = true; // Mặc định hiển thị ảnh flycam
          this.projects[key].flycamLayer = layer;
        } catch (error) {
          console.error(`Lỗi khi load ảnh flycam TMS cho dự án ${key}:`, error);
        }
      }
    }
  }

  /**
   * Bật/Tắt hiển thị lớp ảnh flycam của dự án cụ thể
   * @param {string} projKey Mã định danh dự án
   * @param {boolean} visible Trạng thái hiển thị
   */
  setFlycamVisible(projKey, visible) {
    const proj = this.projects[projKey];
    if (proj && proj.flycamLayer) {
      proj.flycamLayer.show = visible;
    }
  }

  /**
   * Bật/Tắt hiển thị đường viền đỏ ranh giới của dự án cụ thể
   * @param {string} projKey Mã định danh dự án
   * @param {boolean} visible Trạng thái hiển thị
   */
  setBoundaryVisible(projKey, visible) {
    const proj = this.projects[projKey];
    if (proj && proj.boundaryEntity) {
      proj.boundaryEntity.show = visible;
    }
  }

  /**
   * Di chuyển camera đến vùng bao phủ của dự án cụ thể
   * @param {string} projKey Mã định danh dự án
   */
  flyToProject(projKey) {
    const config = this.projectsConfig[projKey];
    if (config && config.boundaryCoords) {
      const rectangle = Cesium.Rectangle.fromDegrees(
        config.boundaryCoords[0],
        config.boundaryCoords[1],
        config.boundaryCoords[2],
        config.boundaryCoords[3]
      );
      this.viewer.camera.flyTo({
        destination: rectangle,
        duration: 2.0 // Thời gian bay 2 giây
      });
    }
  }

  /**
   * Chuyển đổi bản đồ nền
   * @param {string} type 'satellite' (Vệ tinh) | 'street' (Đường phố)
   */
  setBaseMap(type) {
    if (!this.osmLayer) return;
    
    if (type === "street") {
      this.osmLayer.show = true;
    } else {
      this.osmLayer.show = false;
    }
  }
}

// Gán toàn cục để sử dụng trong app.js
window.MapManager = MapManager;
