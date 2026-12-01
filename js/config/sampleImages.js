/**
 * sampleImages.js
 * 미리 준비된 샘플 이미지 목록과 기본 게시글 시드 데이터.
 *
 * [확장 포인트 - Cloudinary]
 * 추후 Cloudinary 업로드 기능이 추가되면, mediaService.js에서
 * 실제 업로드된 secure_url / public_id를 반환하도록 확장할 수 있습니다.
 */
(function (global) {
  const App = (global.GalleryApp = global.GalleryApp || {});

  const SAMPLE_IMAGES = [
    {
      id: "sample-1",
      label: "고요한 산맥의 아침",
      category: "자연",
      url: "https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=900&q=80",
      alt: "안개가 낀 산맥과 호수 풍경",
    },
    {
      id: "sample-2",
      label: "미니멀 건축과 빛",
      category: "건축",
      url: "https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&w=900&q=80",
      alt: "햇살이 비치는 미니멀한 실내 공간",
    },
    {
      id: "sample-3",
      label: "오후의 커피 한 잔",
      category: "일상",
      url: "https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?auto=format&fit=crop&w=900&q=80",
      alt: "따뜻한 라떼 아트가 담긴 커피잔",
    },
    {
      id: "sample-4",
      label: "노을 지는 해변",
      category: "바다",
      url: "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=900&q=80",
      alt: "잔잔한 파도와 맑은 해변 풍경",
    },
    {
      id: "sample-5",
      label: "도심의 야경",
      category: "도시",
      url: "https://images.unsplash.com/photo-1519501025264-65ba15a82390?auto=format&fit=crop&w=900&q=80",
      alt: "불빛이 반짝이는 도시의 밤거리",
    },
    {
      id: "sample-6",
      label: "초록빛 숲속 산책로",
      category: "자연",
      url: "https://images.unsplash.com/photo-1441974231531-c6227db76b6e?auto=format&fit=crop&w=900&q=80",
      alt: "햇살이 스며드는 울창한 숲길",
    },
    {
      id: "sample-7",
      label: "감성 데스크 셋업",
      category: "작업실",
      url: "https://images.unsplash.com/photo-1498050108023-c5249f4df085?auto=format&fit=crop&w=900&q=80",
      alt: "노트북과 소품이 정리된 깔끔한 책상",
    },
    {
      id: "sample-8",
      label: "보태니컬 플랜테리어",
      category: "인테리어",
      url: "https://images.unsplash.com/photo-1463936575829-25148e1db1b8?auto=format&fit=crop&w=900&q=80",
      alt: "싱그러운 실내 화분과 식물들",
    },
  ];

  // 오프라인 환경이나 이미지 로드 실패 시 표시할 인라인 SVG 폴백
  const FALLBACK_IMAGE_SVG =
    "data:image/svg+xml;charset=UTF-8," +
    encodeURIComponent(
      `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="600" viewBox="0 0 800 600">
        <rect width="800" height="600" fill="#eef0f4"/>
        <circle cx="320" cy="240" r="36" fill="#cbd5e1"/>
        <path d="M160 440 L310 290 L430 400 L520 320 L640 440 Z" fill="#cbd5e1"/>
        <text x="400" y="510" text-anchor="middle" font-family="sans-serif" font-size="22" fill="#64748b">이미지를 불러올 수 없습니다</text>
      </svg>`
    );

  // 최초 방문 시 갤러리 레이아웃을 바로 확인할 수 있는 초기 게시글 6개
  const INITIAL_SEED_POSTS = [
    {
      id: "post_seed_1",
      title: "이른 아침, 호수 위로 피어오른 물안개",
      content:
        "새벽 공기를 마시며 도착한 호숫가에서 마주한 풍경입니다.\n산 능선 사이로 부드럽게 스며드는 아침 햇살 덕분에 한참 동안 발걸음을 멈추고 바라보게 되었네요.\n\n잠시 바쁜 일상을 내려두고 자연의 소리에 귀 기울였던 기록을 남겨봅니다.",
      imageUrl: SAMPLE_IMAGES[0].url,
      imageMeta: {
        source: "sample",
        sampleId: SAMPLE_IMAGES[0].id,
        alt: SAMPLE_IMAGES[0].alt,
      },
      author: { uid: null, displayName: "게스트" },
      createdAt: "2026-11-28T08:30:00.000Z",
      updatedAt: "2026-11-28T08:30:00.000Z",
    },
    {
      id: "post_seed_2",
      title: "햇살이 머무는 미니멀한 거실 공간",
      content:
        "불필요한 가구를 비우고 나니 오후 햇살이 벽면에 그리는 그림자가 훨씬 선명해졌습니다.\n여백이 주는 편안함을 느낄 수 있도록 따뜻한 화이트와 우드 톤 위주로 정리해 보았습니다.",
      imageUrl: SAMPLE_IMAGES[1].url,
      imageMeta: {
        source: "sample",
        sampleId: SAMPLE_IMAGES[1].id,
        alt: SAMPLE_IMAGES[1].alt,
      },
      author: { uid: null, displayName: "게스트" },
      createdAt: "2026-11-27T14:15:00.000Z",
      updatedAt: "2026-11-27T14:15:00.000Z",
    },
    {
      id: "post_seed_3",
      title: "주말 오후의 따뜻한 라떼 한 잔",
      content:
        "동네에 새로 문을 연 로스터리 카페에 다녀왔습니다.\n고소한 원두 향과 부드러운 우유 거품이 어우러져 기분 좋은 오후를 보낼 수 있었어요. 다음에는 디저트 메뉴도 함께 도전해 보려고 합니다.",
      imageUrl: SAMPLE_IMAGES[2].url,
      imageMeta: {
        source: "sample",
        sampleId: SAMPLE_IMAGES[2].id,
        alt: SAMPLE_IMAGES[2].alt,
      },
      author: { uid: null, displayName: "게스트" },
      createdAt: "2026-11-25T16:40:00.000Z",
      updatedAt: "2026-11-25T16:40:00.000Z",
    },
    {
      id: "post_seed_4",
      title: "잔잔한 파도 소리가 들리는 해변 산책",
      content:
        "계절이 바뀌어도 바다는 언제나 마음을 차분하게 만들어 주는 것 같습니다.\n수평선 너머로 천천히 물드는 하늘빛을 보며 다음 여행 계획을 세워보았습니다.",
      imageUrl: SAMPLE_IMAGES[3].url,
      imageMeta: {
        source: "sample",
        sampleId: SAMPLE_IMAGES[3].id,
        alt: SAMPLE_IMAGES[3].alt,
      },
      author: { uid: null, displayName: "게스트" },
      createdAt: "2026-11-23T18:05:00.000Z",
      updatedAt: "2026-11-23T18:05:00.000Z",
    },
    {
      id: "post_seed_5",
      title: "퇴근길에 담아본 도심의 밤 풍경",
      content:
        "하루를 마무리하고 집으로 돌아가는 길, 건물마다 켜진 불빛들이 모여 또 다른 풍경을 만들어냅니다.\n분주했던 낮과는 다른 고요한 매력이 느껴지는 순간이었습니다.",
      imageUrl: SAMPLE_IMAGES[4].url,
      imageMeta: {
        source: "sample",
        sampleId: SAMPLE_IMAGES[4].id,
        alt: SAMPLE_IMAGES[4].alt,
      },
      author: { uid: null, displayName: "게스트" },
      createdAt: "2026-11-21T21:20:00.000Z",
      updatedAt: "2026-11-21T21:20:00.000Z",
    },
    {
      id: "post_seed_6",
      title: "집중이 잘 되는 나만의 데스크 셋업",
      content:
        "작업 효율을 높이기 위해 책상 위 케이블을 정리하고 조명을 새로 배치했습니다.\n깔끔해진 공간에서 앞으로 진행할 프로젝트들을 차근차근 기록해 나가려 합니다.",
      imageUrl: SAMPLE_IMAGES[6].url,
      imageMeta: {
        source: "sample",
        sampleId: SAMPLE_IMAGES[6].id,
        alt: SAMPLE_IMAGES[6].alt,
      },
      author: { uid: null, displayName: "게스트" },
      createdAt: "2026-11-19T11:00:00.000Z",
      updatedAt: "2026-11-19T11:00:00.000Z",
    },
  ];

  App.config = {
    STORAGE_KEY: "gallery_board_posts_v1",
    INITIALIZED_KEY: "gallery_board_initialized_v1",
    SAMPLE_IMAGES,
    FALLBACK_IMAGE_SVG,
    INITIAL_SEED_POSTS,
  };
})(window);
