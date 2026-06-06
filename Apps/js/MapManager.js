/**
 * Quản lý các lớp bản đồ, ảnh flycam, viền ranh giới và base maps
 */
class MapManager {
  /**
   * @param {Cesium.Viewer} viewer Đối tượng Cesium Viewer
   * @param {string} flycamUrl Đường dẫn tương đối đến thư mục ảnh flycam TMS
   * @param {number[]} boundaryCoords Mảng tọa độ ranh giới [minx, miny, maxx, maxy]
   */
  constructor(viewer, flycamUrl, boundaryCoords) {
    this.viewer = viewer;
    this.flycamUrl = flycamUrl;
    this.boundaryCoords = boundaryCoords;

    this.flycamLayer = null;
    this.boundaryEntity = null;
    this.osmLayer = null;

    this.initLayers();
  }

  /**
   * Khởi tạo các lớp bản đồ và viền ranh giới
   */
  async initLayers() {
    // 1. Tạo lớp nền Raster (OpenStreetMap) ở chế độ ẩn mặc định
    // (Mặc định Cesium hiển thị ảnh vệ tinh toàn cầu)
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

    // 2. Tạo đường viền đỏ ranh giới bao quanh khu đất
    const rectangle = Cesium.Rectangle.fromDegrees(
      this.boundaryCoords[0],
      this.boundaryCoords[1],
      this.boundaryCoords[2],
      this.boundaryCoords[3]
    );

    this.boundaryEntity = this.viewer.entities.add({
      name: "Ranh giới ảnh flycam",
      rectangle: {
        coordinates: rectangle,
        fill: false,
        outline: true,
        outlineColor: Cesium.Color.RED,
        outlineWidth: 3.0
      },
      show: true // Mặc định hiển thị viền ranh giới
    });

    // 3. Nạp ảnh flycam từ thư mục TMS
    try {
      const tmsProvider = await Cesium.TileMapServiceImageryProvider.fromUrl(this.flycamUrl);
      this.flycamLayer = this.viewer.imageryLayers.addImageryProvider(tmsProvider);
      this.flycamLayer.show = true; // Mặc định hiển thị ảnh flycam
    } catch (error) {
      console.error("Lỗi khi load ảnh flycam TMS:", error);
    }
  }

  /**
   * Bật/Tắt hiển thị lớp ảnh flycam
   * @param {boolean} visible 
   */
  setFlycamVisible(visible) {
    if (this.flycamLayer) {
      this.flycamLayer.show = visible;
    }
  }

  /**
   * Bật/Tắt hiển thị đường viền đỏ ranh giới
   * @param {boolean} visible 
   */
  setBoundaryVisible(visible) {
    if (this.boundaryEntity) {
      this.boundaryEntity.show = visible;
    }
  }

  /**
   * Chuyển đổi bản đồ nền
   * @param {string} type 'satellite' (Vệ tinh) | 'street' (Đường phố Raster)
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

// Export module nếu dùng ES6 import, hoặc gán toàn cục để dễ nhúng
window.MapManager = MapManager;
