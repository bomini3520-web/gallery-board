/**
 * app.js
 * 갤러리 게시판 UI 렌더링 및 이벤트 제어 계층.
 * 데이터 저장(postService), 이미지(mediaService), 인증(authService)과 분리되어 있어
 * 백엔드/스토리지 교체 시 UI 코드를 거의 수정하지 않고 확장할 수 있습니다.
 */
(function (global) {
  const App = (global.GalleryApp = global.GalleryApp || {});

  const state = {
    posts: [],
    activePostId: null,
    editingPostId: null,
    selectedSampleId: null,
    toastTimer: null,
  };

  // DOM 요소 캐시
  const dom = {};

  function cacheDom() {
    dom.galleryGrid = document.getElementById("galleryGrid");
    dom.emptyState = document.getElementById("emptyState");
    dom.postCountBadge = document.getElementById("postCountBadge");

    dom.openCreateBtn = document.getElementById("openCreateBtn");
    dom.emptyCreateBtn = document.getElementById("emptyCreateBtn");

    // 상세 보기 모달
    dom.detailModal = document.getElementById("detailModal");
    dom.detailImage = document.getElementById("detailImage");
    dom.detailDate = document.getElementById("detailDate");
    dom.detailEditedBadge = document.getElementById("detailEditedBadge");
    dom.detailTitle = document.getElementById("detailTitle");
    dom.detailContent = document.getElementById("detailContent");
    dom.detailEditBtn = document.getElementById("detailEditBtn");
    dom.detailDeleteBtn = document.getElementById("detailDeleteBtn");

    // 작성 / 수정 모달
    dom.formModal = document.getElementById("formModal");
    dom.formModalTitle = document.getElementById("formModalTitle");
    dom.postForm = document.getElementById("postForm");
    dom.postIdInput = document.getElementById("postIdInput");
    dom.formImagePreview = document.getElementById("formImagePreview");
    dom.selectedImageLabel = document.getElementById("selectedImageLabel");
    dom.sampleImagePicker = document.getElementById("sampleImagePicker");
    dom.postTitleInput = document.getElementById("postTitleInput");
    dom.titleCharCount = document.getElementById("titleCharCount");
    dom.postContentInput = document.getElementById("postContentInput");
    dom.formErrorMsg = document.getElementById("formErrorMsg");
    dom.formSubmitBtn = document.getElementById("formSubmitBtn");

    // 삭제 확인 모달
    dom.confirmModal = document.getElementById("confirmModal");
    dom.confirmDeleteBtn = document.getElementById("confirmDeleteBtn");

    // 토스트
    dom.toast = document.getElementById("toast");
  }

  /* ------------------------------------------------------------------------
     Modal Utilities
     ------------------------------------------------------------------------ */
  function syncBodyScrollLock() {
    const anyOpen = [dom.detailModal, dom.formModal, dom.confirmModal].some(
      (modal) => !modal.hidden
    );
    document.body.classList.toggle("modal-open", anyOpen);
  }

  function openModal(modalEl) {
    modalEl.hidden = false;
    syncBodyScrollLock();
  }

  function closeModal(modalEl) {
    modalEl.hidden = true;
    syncBodyScrollLock();
  }

  function showToast(message) {
    dom.toast.textContent = message;
    dom.toast.hidden = false;
    if (state.toastTimer) {
      clearTimeout(state.toastTimer);
    }
    state.toastTimer = setTimeout(() => {
      dom.toast.hidden = true;
    }, 2400);
  }

  function attachFallbackHandler(imgEl) {
    imgEl.onerror = function () {
      imgEl.onerror = null;
      imgEl.src = App.mediaService.getFallbackImage();
    };
  }

  /* ------------------------------------------------------------------------
     Gallery Rendering
     ------------------------------------------------------------------------ */
  async function loadAndRenderPosts() {
    try {
      state.posts = await App.postService.getPosts();
    } catch (error) {
      console.error("게시글 불러오기 실패:", error);
      showToast("게시글을 불러오지 못했습니다. Firestore 설정/규칙을 확인해 주세요.");
      state.posts = [];
    }
    renderGallery();
  }

  function renderGallery() {
    const posts = state.posts;
    dom.postCountBadge.textContent = `총 ${posts.length}개`;
    dom.galleryGrid.innerHTML = "";

    if (posts.length === 0) {
      dom.galleryGrid.hidden = true;
      dom.emptyState.hidden = false;
      return;
    }

    dom.galleryGrid.hidden = false;
    dom.emptyState.hidden = true;

    const fragment = document.createDocumentFragment();
    posts.forEach((post) => {
      fragment.appendChild(createCardElement(post));
    });
    dom.galleryGrid.appendChild(fragment);
  }

  function createCardElement(post) {
    const article = document.createElement("article");
    article.className = "gallery-card";
    article.tabIndex = 0;
    article.setAttribute("role", "button");
    article.setAttribute("aria-label", `${post.title} 게시글 보기`);
    article.dataset.postId = post.id;

    // 썸네일 영역
    const thumbWrap = document.createElement("div");
    thumbWrap.className = "card-thumb-wrap";

    const img = document.createElement("img");
    img.className = "card-thumb";
    img.src = post.imageUrl;
    img.alt = (post.imageMeta && post.imageMeta.alt) || post.title;
    img.loading = "lazy";
    attachFallbackHandler(img);
    thumbWrap.appendChild(img);

    // 텍스트 영역
    const body = document.createElement("div");
    body.className = "card-body";

    const title = document.createElement("h2");
    title.className = "card-title";
    title.textContent = post.title;

    const excerpt = document.createElement("p");
    excerpt.className = "card-excerpt";
    excerpt.textContent = post.content;

    const footer = document.createElement("div");
    footer.className = "card-footer";

    const dateEl = document.createElement("time");
    dateEl.dateTime = post.createdAt;
    dateEl.textContent = App.dateUtils.formatDate(post.createdAt);

    const moreEl = document.createElement("span");
    moreEl.className = "card-more";
    moreEl.textContent = "자세히 보기 →";

    footer.appendChild(dateEl);
    footer.appendChild(moreEl);

    body.appendChild(title);
    body.appendChild(excerpt);
    body.appendChild(footer);

    article.appendChild(thumbWrap);
    article.appendChild(body);

    const openHandler = () => openDetailView(post.id);
    article.addEventListener("click", openHandler);
    article.addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        openHandler();
      }
    });

    return article;
  }

  /* ------------------------------------------------------------------------
     Detail View
     ------------------------------------------------------------------------ */
  async function openDetailView(postId) {
    const post = await App.postService.getPostById(postId);
    if (!post) {
      showToast("게시글을 찾을 수 없습니다.");
      await loadAndRenderPosts();
      return;
    }

    state.activePostId = post.id;

    attachFallbackHandler(dom.detailImage);
    dom.detailImage.src = post.imageUrl;
    dom.detailImage.alt = (post.imageMeta && post.imageMeta.alt) || post.title;

    dom.detailDate.textContent = App.dateUtils.formatDateTime(post.createdAt);
    dom.detailDate.dateTime = post.createdAt;

    const isEdited =
      post.updatedAt &&
      post.createdAt &&
      new Date(post.updatedAt).getTime() - new Date(post.createdAt).getTime() > 1000;
    dom.detailEditedBadge.hidden = !isEdited;

    dom.detailTitle.textContent = post.title;
    dom.detailContent.textContent = post.content;

    // 추후 Firebase Auth 연동 시 작성자 권한에 따라 수정/삭제 버튼 표시 제어
    const canModify = App.authService.canModifyPost(post);
    dom.detailEditBtn.hidden = !canModify;
    dom.detailDeleteBtn.hidden = !canModify;

    openModal(dom.detailModal);
  }

  /* ------------------------------------------------------------------------
     Sample Image Picker & Create/Edit Form
     ------------------------------------------------------------------------ */
  function renderSampleImagePicker() {
    const samples = App.mediaService.getSampleImages();
    dom.sampleImagePicker.innerHTML = "";

    samples.forEach((sample) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "sample-option";
      btn.setAttribute("role", "radio");
      btn.setAttribute("aria-checked", "false");
      btn.setAttribute("aria-label", `${sample.label} (${sample.category})`);
      btn.dataset.sampleId = sample.id;

      const img = document.createElement("img");
      img.src = sample.url;
      img.alt = sample.alt;
      img.loading = "lazy";
      attachFallbackHandler(img);

      const check = document.createElement("span");
      check.className = "sample-option-check";
      check.setAttribute("aria-hidden", "true");
      check.innerHTML =
        '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>';

      btn.appendChild(img);
      btn.appendChild(check);
      btn.addEventListener("click", () => selectSampleImage(sample.id));

      dom.sampleImagePicker.appendChild(btn);
    });
  }

  function selectSampleImage(sampleId) {
    const sample = App.mediaService.findSampleById(sampleId);
    state.selectedSampleId = sample.id;

    attachFallbackHandler(dom.formImagePreview);
    dom.formImagePreview.src = sample.url;
    dom.formImagePreview.alt = sample.alt;
    dom.selectedImageLabel.textContent = `${sample.category} · ${sample.label}`;

    const options = dom.sampleImagePicker.querySelectorAll(".sample-option");
    options.forEach((opt) => {
      const isSelected = opt.dataset.sampleId === sample.id;
      opt.setAttribute("aria-checked", String(isSelected));
    });
  }

  function updateTitleCharCount() {
    const len = dom.postTitleInput.value.length;
    dom.titleCharCount.textContent = `${len} / 80`;
  }

  function showFormError(message) {
    dom.formErrorMsg.textContent = message;
    dom.formErrorMsg.hidden = false;
  }

  function clearFormError() {
    dom.formErrorMsg.textContent = "";
    dom.formErrorMsg.hidden = true;
  }

  function openCreateForm() {
    state.editingPostId = null;
    dom.postIdInput.value = "";
    dom.formModalTitle.textContent = "새 게시글 작성";
    dom.formSubmitBtn.textContent = "게시글 등록";
    dom.postTitleInput.value = "";
    dom.postContentInput.value = "";
    clearFormError();
    updateTitleCharCount();

    const samples = App.mediaService.getSampleImages();
    selectSampleImage(samples[0].id);

    openModal(dom.formModal);
    dom.postTitleInput.focus();
  }

  async function openEditForm(postId) {
    const post = await App.postService.getPostById(postId);
    if (!post) {
      showToast("수정할 게시글을 찾을 수 없습니다.");
      return;
    }

    state.editingPostId = post.id;
    dom.postIdInput.value = post.id;
    dom.formModalTitle.textContent = "게시글 수정";
    dom.formSubmitBtn.textContent = "수정 완료";
    dom.postTitleInput.value = post.title;
    dom.postContentInput.value = post.content;
    clearFormError();
    updateTitleCharCount();

    const matchedSample =
      (post.imageMeta && post.imageMeta.sampleId) ||
      (App.mediaService.findSampleByUrl(post.imageUrl) || {}).id ||
      App.mediaService.getSampleImages()[0].id;
    selectSampleImage(matchedSample);

    closeModal(dom.detailModal);
    openModal(dom.formModal);
    dom.postTitleInput.focus();
  }

  async function handleFormSubmit(event) {
    event.preventDefault();
    clearFormError();

    const title = dom.postTitleInput.value.trim();
    const content = dom.postContentInput.value.trim();

    if (!title) {
      showFormError("게시글 제목을 입력해 주세요.");
      dom.postTitleInput.focus();
      return;
    }

    if (!content) {
      showFormError("게시글 내용을 입력해 주세요.");
      dom.postContentInput.focus();
      return;
    }

    const imagePayload = App.mediaService.buildImagePayload(state.selectedSampleId);

    try {
      if (state.editingPostId) {
        const updatedId = state.editingPostId;
        await App.postService.updatePost(updatedId, {
          title,
          content,
          ...imagePayload,
        });
        closeModal(dom.formModal);
        await loadAndRenderPosts();
        showToast("게시글이 수정되었습니다.");
        await openDetailView(updatedId);
      } else {
        await App.postService.createPost({
          title,
          content,
          ...imagePayload,
        });
        closeModal(dom.formModal);
        await loadAndRenderPosts();
        showToast("새 게시글이 등록되었습니다.");
      }
    } catch (error) {
      console.error(error);
      showFormError("저장 중 오류가 발생했습니다. 다시 시도해 주세요.");
    }
  }

  /* ------------------------------------------------------------------------
     Delete Flow
     ------------------------------------------------------------------------ */
  function openDeleteConfirm() {
    if (!state.activePostId) return;
    openModal(dom.confirmModal);
  }

  async function handleConfirmDelete() {
    if (!state.activePostId) return;
    const targetId = state.activePostId;

    try {
      await App.postService.deletePost(targetId);
      state.activePostId = null;
      closeModal(dom.confirmModal);
      closeModal(dom.detailModal);
      await loadAndRenderPosts();
      showToast("게시글이 삭제되었습니다.");
    } catch (error) {
      console.error(error);
      showToast("삭제 중 오류가 발생했습니다.");
    }
  }

  /* ------------------------------------------------------------------------
     Event Binding & Initialization
     ------------------------------------------------------------------------ */
  function bindEvents() {
    dom.openCreateBtn.addEventListener("click", openCreateForm);
    dom.emptyCreateBtn.addEventListener("click", openCreateForm);

    dom.detailEditBtn.addEventListener("click", () => {
      if (state.activePostId) {
        openEditForm(state.activePostId);
      }
    });

    dom.detailDeleteBtn.addEventListener("click", openDeleteConfirm);
    dom.confirmDeleteBtn.addEventListener("click", handleConfirmDelete);

    dom.postForm.addEventListener("submit", handleFormSubmit);
    dom.postTitleInput.addEventListener("input", updateTitleCharCount);

    // 모달 닫기 버튼
    document.querySelectorAll("[data-close-modal]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const targetId = btn.dataset.closeModal;
        const modal = document.getElementById(targetId);
        if (modal) closeModal(modal);
      });
    });

    // 배경 클릭으로 모달 닫기
    [dom.detailModal, dom.formModal, dom.confirmModal].forEach((modal) => {
      modal.addEventListener("click", (event) => {
        if (event.target === modal) {
          closeModal(modal);
        }
      });
    });

    // ESC 키로 최상단 모달 닫기
    document.addEventListener("keydown", (event) => {
      if (event.key !== "Escape") return;
      if (!dom.confirmModal.hidden) {
        closeModal(dom.confirmModal);
      } else if (!dom.formModal.hidden) {
        closeModal(dom.formModal);
      } else if (!dom.detailModal.hidden) {
        closeModal(dom.detailModal);
      }
    });
  }

  async function init() {
    cacheDom();
    renderSampleImagePicker();
    bindEvents();
    await loadAndRenderPosts();
  }

  document.addEventListener("DOMContentLoaded", init);
})(window);
