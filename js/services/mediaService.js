/**
 * mediaService.js
 * 이미지 선택 및 URL 처리를 담당하는 미디어 서비스 계층.
 *
 * [확장 포인트 - Cloudinary]
 * 추후 Cloudinary를 연결할 때 이 파일에 uploadImage(file) 메서드를 구현하고,
 * Cloudinary Upload Preset으로 전송해 반환받은 secure_url과 public_id를
 * imageMeta에 저장하도록 확장하면 UI 코드 변경을 최소화할 수 있습니다.
 */
(function (global) {
  const App = (global.GalleryApp = global.GalleryApp || {});

  function getSampleImages() {
    return App.config.SAMPLE_IMAGES.slice();
  }

  function findSampleById(sampleId) {
    return (
      App.config.SAMPLE_IMAGES.find((item) => item.id === sampleId) ||
      App.config.SAMPLE_IMAGES[0]
    );
  }

  function findSampleByUrl(url) {
    return App.config.SAMPLE_IMAGES.find((item) => item.url === url) || null;
  }

  function getFallbackImage() {
    return App.config.FALLBACK_IMAGE_SVG;
  }

  /**
   * 게시글 저장용 이미지 데이터 객체 생성
   * 추후 Cloudinary 연동 시 source: "cloudinary", publicId 등을 포함하도록 확장 가능
   */
  function buildImagePayload(sampleId) {
    const selected = findSampleById(sampleId);
    return {
      imageUrl: selected.url,
      imageMeta: {
        source: "sample",
        sampleId: selected.id,
        alt: selected.alt,
      },
    };
  }

  App.mediaService = {
    getSampleImages,
    findSampleById,
    findSampleByUrl,
    getFallbackImage,
    buildImagePayload,
  };
})(window);
