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
    currentUser: null,
    authMode: "login",
    activePostId: null,
    editingPostId: null,
    selectedFile: null,
    previewObjectUrl: null,
    existingImageUrl: "",
    existingImageMeta: null,
    isSubmitting: false,
    isAuthSubmitting: false,
    toastTimer: null,
  };

  // DOM 요소 캐시
  const dom = {};

  function cacheDom() {
    dom.galleryGrid = document.getElementById("galleryGrid");
    dom.emptyState = document.getElementById("emptyState");
    dom.postCountBadge = document.getElementById("postCountBadge");
    dom.toolbarHint = document.getElementById("toolbarHint");

    // 헤더 인증 UI
    dom.authSlot = document.getElementById("authSlot");
    dom.authGuestControls = document.getElementById("authGuestControls");
    dom.authUserControls = document.getElementById("authUserControls");
    dom.authUserAvatar = document.getElementById("authUserAvatar");
    dom.authUserName = document.getElementById("authUserName");
    dom.openLoginBtn = document.getElementById("openLoginBtn");
    dom.openSignupBtn = document.getElementById("openSignupBtn");
    dom.logoutBtn = document.getElementById("logoutBtn");

    dom.openCreateBtn = document.getElementById("openCreateBtn");
    dom.emptyCreateBtn = document.getElementById("emptyCreateBtn");

    // 상세 보기 모달
    dom.detailModal = document.getElementById("detailModal");
    dom.detailDialog = document.getElementById("detailDialog");
    dom.detailMedia = document.getElementById("detailMedia");
    dom.detailImage = document.getElementById("detailImage");
    dom.detailAuthor = document.getElementById("detailAuthor");
    dom.detailAuthorAvatar = document.getElementById("detailAuthorAvatar");
    dom.detailAuthorName = document.getElementById("detailAuthorName");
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
    dom.imageDropZone = document.getElementById("imageDropZone");
    dom.formImagePreview = document.getElementById("formImagePreview");
    dom.formImagePlaceholder = document.getElementById("formImagePlaceholder");
    dom.selectedImageLabel = document.getElementById("selectedImageLabel");
    dom.imageFileInput = document.getElementById("imageFileInput");
    dom.selectImageLabel = document.getElementById("selectImageLabel");
    dom.removeImageBtn = document.getElementById("removeImageBtn");
    dom.uploadProgress = document.getElementById("uploadProgress");
    dom.uploadProgressBar = document.getElementById("uploadProgressBar");
    dom.uploadProgressText = document.getElementById("uploadProgressText");
    dom.postTitleInput = document.getElementById("postTitleInput");
    dom.titleCharCount = document.getElementById("titleCharCount");
    dom.postContentInput = document.getElementById("postContentInput");
    dom.formErrorMsg = document.getElementById("formErrorMsg");
    dom.formSubmitBtn = document.getElementById("formSubmitBtn");

    // 삭제 확인 모달
    dom.confirmModal = document.getElementById("confirmModal");
    dom.confirmDeleteBtn = document.getElementById("confirmDeleteBtn");

    // 로그인 / 회원가입 모달
    dom.authModal = document.getElementById("authModal");
    dom.authModalTitle = document.getElementById("authModalTitle");
    dom.authTabLogin = document.getElementById("authTabLogin");
    dom.authTabSignup = document.getElementById("authTabSignup");
    dom.authForm = document.getElementById("authForm");
    dom.authNameGroup = document.getElementById("authNameGroup");
    dom.authNameInput = document.getElementById("authNameInput");
    dom.authEmailInput = document.getElementById("authEmailInput");
    dom.authPasswordInput = document.getElementById("authPasswordInput");
    dom.authPasswordConfirmGroup = document.getElementById("authPasswordConfirmGroup");
    dom.authPasswordConfirmInput = document.getElementById("authPasswordConfirmInput");
    dom.authErrorMsg = document.getElementById("authErrorMsg");
    dom.authSubmitBtn = document.getElementById("authSubmitBtn");
    dom.authSwitchText = document.getElementById("authSwitchText");
    dom.authSwitchBtn = document.getElementById("authSwitchBtn");

    // 토스트
    dom.toast = document.getElementById("toast");
  }

  /* ------------------------------------------------------------------------
     Modal Utilities
     ------------------------------------------------------------------------ */
  function syncBodyScrollLock() {
    const anyOpen = [dom.detailModal, dom.formModal, dom.confirmModal, dom.authModal].some(
      (modal) => !modal.hidden
    );
    document.body.classList.toggle("modal-open", anyOpen);
  }

  function openModal(modalEl) {
    modalEl.hidden = false;
    syncBodyScrollLock();
  }

  function closeModal(modalEl) {
    if (modalEl === dom.formModal && state.isSubmitting) {
      return;
    }
    if (modalEl === dom.authModal && state.isAuthSubmitting) {
      return;
    }
    if (modalEl === dom.formModal) {
      revokePreviewObjectUrl();
    }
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

  function getAuthorDisplayName(post) {
    if (post && post.author) {
      if (typeof post.author.displayName === "string" && post.author.displayName.trim()) {
        return post.author.displayName.trim();
      }
      if (typeof post.author.email === "string" && post.author.email.includes("@")) {
        return post.author.email.split("@")[0];
      }
    }
    return "알 수 없음";
  }

  function getInitialChar(name) {
    const trimmed = typeof name === "string" ? name.trim() : "";
    return trimmed ? trimmed.charAt(0).toUpperCase() : "?";
  }

  /* ------------------------------------------------------------------------
     Authentication UI & Modal
     ------------------------------------------------------------------------ */
  function renderAuthUI(user) {
    const signedIn = Boolean(user && user.uid);
    dom.authGuestControls.hidden = signedIn;
    dom.authUserControls.hidden = !signedIn;
    dom.openCreateBtn.hidden = !signedIn;

    if (signedIn) {
      const displayName = user.displayName || "사용자";
      dom.authUserAvatar.textContent = getInitialChar(displayName);
      dom.authUserName.textContent = displayName;
      dom.authUserName.title = user.email || displayName;
      dom.emptyCreateBtn.textContent = "첫 게시글 작성하기";
      if (dom.toolbarHint) {
        dom.toolbarHint.textContent = "카드를 클릭하면 게시글 상세 내용을 확인할 수 있습니다.";
      }
    } else {
      dom.authUserAvatar.textContent = "";
      dom.authUserName.textContent = "";
      dom.authUserName.removeAttribute("title");
      dom.emptyCreateBtn.textContent = "로그인 후 첫 게시글 작성하기";
      if (dom.toolbarHint) {
        dom.toolbarHint.textContent =
          "로그인하면 새 게시글을 작성할 수 있습니다. 카드를 클릭해 상세 내용을 확인하세요.";
      }
    }
  }

  function handleAuthStateChanged(user) {
    state.currentUser = user;
    renderAuthUI(user);
    renderGallery();

    if (!dom.detailModal.hidden && state.activePostId) {
      const activePost = state.posts.find((item) => item.id === state.activePostId);
      const canModify = activePost ? App.authService.canModifyPost(activePost) : false;
      dom.detailEditBtn.hidden = !canModify;
      dom.detailDeleteBtn.hidden = !canModify;
    }

    if (!user) {
      if (!dom.confirmModal.hidden) {
        closeModal(dom.confirmModal);
      }
      if (!dom.formModal.hidden && !state.isSubmitting) {
        closeModal(dom.formModal);
      }
    }
  }

  function showAuthError(message) {
    dom.authErrorMsg.textContent = message;
    dom.authErrorMsg.hidden = false;
  }

  function clearAuthError() {
    dom.authErrorMsg.textContent = "";
    dom.authErrorMsg.hidden = true;
  }

  function setAuthSubmittingState(submitting) {
    state.isAuthSubmitting = submitting;
    dom.authNameInput.disabled = submitting;
    dom.authEmailInput.disabled = submitting;
    dom.authPasswordInput.disabled = submitting;
    dom.authPasswordConfirmInput.disabled = submitting;
    dom.authTabLogin.disabled = submitting;
    dom.authTabSignup.disabled = submitting;
    dom.authSubmitBtn.disabled = submitting;
    dom.authSwitchBtn.disabled = submitting;
    dom.authModal
      .querySelectorAll('[data-close-modal="authModal"]')
      .forEach((btn) => {
        btn.disabled = submitting;
      });

    if (submitting) {
      dom.authSubmitBtn.textContent =
        state.authMode === "signup" ? "가입 처리 중..." : "로그인 중...";
    } else {
      dom.authSubmitBtn.textContent = state.authMode === "signup" ? "회원가입" : "로그인";
    }
  }

  function setAuthMode(mode) {
    const isSignup = mode === "signup";
    state.authMode = isSignup ? "signup" : "login";

    dom.authModalTitle.textContent = isSignup ? "회원가입" : "로그인";
    dom.authTabLogin.classList.toggle("is-active", !isSignup);
    dom.authTabSignup.classList.toggle("is-active", isSignup);
    dom.authTabLogin.setAttribute("aria-selected", String(!isSignup));
    dom.authTabSignup.setAttribute("aria-selected", String(isSignup));

    dom.authNameGroup.hidden = !isSignup;
    dom.authPasswordConfirmGroup.hidden = !isSignup;
    dom.authPasswordConfirmInput.required = isSignup;
    dom.authPasswordInput.setAttribute(
      "autocomplete",
      isSignup ? "new-password" : "current-password"
    );

    dom.authSubmitBtn.textContent = isSignup ? "회원가입" : "로그인";
    dom.authSwitchText.textContent = isSignup
      ? "이미 계정이 있으신가요?"
      : "아직 계정이 없으신가요?";
    dom.authSwitchBtn.textContent = isSignup ? "로그인" : "회원가입";
    clearAuthError();
  }

  function openAuthModal(mode = "login") {
    dom.authForm.reset();
    setAuthMode(mode);
    setAuthSubmittingState(false);
    openModal(dom.authModal);

    if (mode === "signup") {
      dom.authNameInput.focus();
    } else {
      dom.authEmailInput.focus();
    }
  }

  async function handleAuthSubmit(event) {
    event.preventDefault();
    if (state.isAuthSubmitting) return;
    clearAuthError();

    const email = dom.authEmailInput.value.trim();
    const password = dom.authPasswordInput.value;
    const displayName = dom.authNameInput.value.trim();
    const passwordConfirm = dom.authPasswordConfirmInput.value;

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      showAuthError("올바른 이메일 주소를 입력해 주세요.");
      dom.authEmailInput.focus();
      return;
    }

    if (!password || password.length < 6) {
      showAuthError("비밀번호는 6자 이상 입력해 주세요.");
      dom.authPasswordInput.focus();
      return;
    }

    if (state.authMode === "signup" && password !== passwordConfirm) {
      showAuthError("비밀번호와 비밀번호 확인이 일치하지 않습니다.");
      dom.authPasswordConfirmInput.focus();
      return;
    }

    setAuthSubmittingState(true);

    try {
      if (state.authMode === "signup") {
        await App.authService.signUp({ email, password, displayName });
        setAuthSubmittingState(false);
        closeModal(dom.authModal);
        showToast("회원가입이 완료되었습니다. 환영합니다!");
      } else {
        await App.authService.signIn({ email, password });
        setAuthSubmittingState(false);
        closeModal(dom.authModal);
        showToast("로그인되었습니다.");
      }
    } catch (error) {
      console.error("인증 처리 실패:", error);
      setAuthSubmittingState(false);
      showAuthError((error && error.message) || "인증 처리 중 오류가 발생했습니다.");
    }
  }

  async function handleLogout() {
    try {
      await App.authService.signOut();
      showToast("로그아웃되었습니다.");
    } catch (error) {
      console.error("로그아웃 실패:", error);
      showToast("로그아웃 중 오류가 발생했습니다.");
    }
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

    if (post.imageUrl) {
      const img = document.createElement("img");
      img.className = "card-thumb";
      img.src = post.imageUrl;
      img.alt = (post.imageMeta && post.imageMeta.alt) || post.title;
      img.loading = "lazy";
      attachFallbackHandler(img);
      thumbWrap.appendChild(img);
    } else {
      const placeholder = document.createElement("div");
      placeholder.className = "card-thumb-placeholder";
      placeholder.innerHTML =
        '<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="3"></rect><circle cx="8.5" cy="8.5" r="1.5"></circle><path d="M21 15l-5-5L5 21"></path></svg>' +
        "<span>이미지 없음</span>";
      thumbWrap.appendChild(placeholder);
    }

    // 텍스트 영역
    const body = document.createElement("div");
    body.className = "card-body";

    const title = document.createElement("h2");
    title.className = "card-title";
    title.textContent = post.title;

    const excerpt = document.createElement("p");
    excerpt.className = "card-excerpt";
    excerpt.textContent = post.content;

    const authorRow = document.createElement("div");
    authorRow.className = "card-author-row";

    const authorWrap = document.createElement("span");
    authorWrap.className = "card-author";

    const authorName = getAuthorDisplayName(post);
    const authorAvatar = document.createElement("span");
    authorAvatar.className = "author-avatar-sm";
    authorAvatar.setAttribute("aria-hidden", "true");
    authorAvatar.textContent = getInitialChar(authorName);

    const authorNameEl = document.createElement("span");
    authorNameEl.className = "card-author-name";
    authorNameEl.textContent = authorName;

    authorWrap.appendChild(authorAvatar);
    authorWrap.appendChild(authorNameEl);
    authorRow.appendChild(authorWrap);

    if (App.authService.canModifyPost(post)) {
      const myBadge = document.createElement("span");
      myBadge.className = "my-post-badge";
      myBadge.textContent = "내 글";
      authorRow.appendChild(myBadge);
    }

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
    body.appendChild(authorRow);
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

    if (post.imageUrl) {
      dom.detailMedia.hidden = false;
      dom.detailDialog.classList.remove("no-media");
      attachFallbackHandler(dom.detailImage);
      dom.detailImage.src = post.imageUrl;
      dom.detailImage.alt = (post.imageMeta && post.imageMeta.alt) || post.title;
    } else {
      dom.detailMedia.hidden = true;
      dom.detailDialog.classList.add("no-media");
      dom.detailImage.onerror = null;
      dom.detailImage.removeAttribute("src");
      dom.detailImage.alt = "";
    }

    const authorName = getAuthorDisplayName(post);
    dom.detailAuthorAvatar.textContent = getInitialChar(authorName);
    dom.detailAuthorName.textContent = authorName;

    dom.detailDate.textContent = App.dateUtils.formatDateTime(post.createdAt);
    dom.detailDate.dateTime = post.createdAt;

    const isEdited =
      post.updatedAt &&
      post.createdAt &&
      new Date(post.updatedAt).getTime() - new Date(post.createdAt).getTime() > 1000;
    dom.detailEditedBadge.hidden = !isEdited;

    dom.detailTitle.textContent = post.title;
    dom.detailContent.textContent = post.content;

    // 현재 로그인한 사용자의 UID를 기준으로 수정/삭제 버튼 표시 제어
    const canModify = App.authService.canModifyPost(post);
    dom.detailEditBtn.hidden = !canModify;
    dom.detailDeleteBtn.hidden = !canModify;

    openModal(dom.detailModal);
  }

  /* ------------------------------------------------------------------------
     Image Upload Preview & Create/Edit Form
     ------------------------------------------------------------------------ */
  function formatFileSize(bytes) {
    if (bytes < 1024 * 1024) {
      return `${Math.max(1, Math.round(bytes / 1024))}KB`;
    }
    return `${(bytes / (1024 * 1024)).toFixed(1)}MB`;
  }

  function revokePreviewObjectUrl() {
    if (state.previewObjectUrl) {
      URL.revokeObjectURL(state.previewObjectUrl);
      state.previewObjectUrl = null;
    }
  }

  function setUploadProgress(visible, percent = 0, text = "") {
    dom.uploadProgress.hidden = !visible;
    dom.uploadProgressBar.style.width = `${percent}%`;
    dom.uploadProgressText.textContent = text || `업로드 중... ${percent}%`;
  }

  function setSubmittingState(submitting, buttonText) {
    state.isSubmitting = submitting;
    dom.formSubmitBtn.disabled = submitting;
    dom.removeImageBtn.disabled = submitting;
    dom.imageFileInput.disabled = submitting;
    dom.postTitleInput.disabled = submitting;
    dom.postContentInput.disabled = submitting;
    dom.selectImageLabel.classList.toggle("is-disabled", submitting);
    dom.formModal
      .querySelectorAll('[data-close-modal="formModal"]')
      .forEach((btn) => {
        btn.disabled = submitting;
      });
    if (buttonText) {
      dom.formSubmitBtn.textContent = buttonText;
    }
  }

  function updateImagePreviewUI() {
    if (state.selectedFile && state.previewObjectUrl) {
      dom.formImagePreview.onerror = null;
      dom.formImagePreview.src = state.previewObjectUrl;
      dom.formImagePreview.alt = state.selectedFile.name;
      dom.formImagePreview.hidden = false;
      dom.formImagePlaceholder.hidden = true;
      dom.imageDropZone.classList.add("has-image");
      dom.selectedImageLabel.textContent = `${state.selectedFile.name} (${formatFileSize(
        state.selectedFile.size
      )})`;
      dom.selectImageLabel.textContent = "이미지 변경";
      dom.removeImageBtn.hidden = false;
      return;
    }

    if (state.existingImageUrl) {
      attachFallbackHandler(dom.formImagePreview);
      dom.formImagePreview.src = state.existingImageUrl;
      dom.formImagePreview.alt =
        (state.existingImageMeta && state.existingImageMeta.alt) || "기존 대표 이미지";
      dom.formImagePreview.hidden = false;
      dom.formImagePlaceholder.hidden = true;
      dom.imageDropZone.classList.add("has-image");
      dom.selectedImageLabel.textContent = "기존 이미지가 설정되어 있습니다";
      dom.selectImageLabel.textContent = "이미지 변경";
      dom.removeImageBtn.hidden = false;
      return;
    }

    dom.formImagePreview.onerror = null;
    dom.formImagePreview.removeAttribute("src");
    dom.formImagePreview.hidden = true;
    dom.formImagePlaceholder.hidden = false;
    dom.imageDropZone.classList.remove("has-image");
    dom.selectedImageLabel.textContent = "이미지를 첨부하지 않아도 등록할 수 있어요";
    dom.selectImageLabel.textContent = "이미지 선택";
    dom.removeImageBtn.hidden = true;
  }

  function handleFileSelected(file) {
    if (!file) return;
    clearFormError();

    const validationError = App.mediaService.validateImageFile(file);
    if (validationError) {
      dom.imageFileInput.value = "";
      showFormError(validationError);
      return;
    }

    revokePreviewObjectUrl();
    state.selectedFile = file;
    state.previewObjectUrl = URL.createObjectURL(file);
    updateImagePreviewUI();
  }

  function handleRemoveImage() {
    if (state.isSubmitting) return;
    revokePreviewObjectUrl();
    state.selectedFile = null;
    state.existingImageUrl = "";
    state.existingImageMeta = null;
    dom.imageFileInput.value = "";
    clearFormError();
    updateImagePreviewUI();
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
    if (!App.authService.isSignedIn()) {
      showToast("로그인한 사용자만 게시글을 작성할 수 있습니다.");
      openAuthModal("login");
      return;
    }

    state.editingPostId = null;
    state.selectedFile = null;
    state.existingImageUrl = "";
    state.existingImageMeta = null;
    revokePreviewObjectUrl();

    dom.postIdInput.value = "";
    dom.formModalTitle.textContent = "새 게시글 작성";
    dom.postTitleInput.value = "";
    dom.postContentInput.value = "";
    dom.imageFileInput.value = "";
    setUploadProgress(false);
    setSubmittingState(false, "게시글 등록");
    clearFormError();
    updateTitleCharCount();
    updateImagePreviewUI();

    openModal(dom.formModal);
    dom.postTitleInput.focus();
  }

  async function openEditForm(postId) {
    const post = await App.postService.getPostById(postId);
    if (!post) {
      showToast("수정할 게시글을 찾을 수 없습니다.");
      return;
    }

    if (!App.authService.canModifyPost(post)) {
      showToast("본인이 작성한 게시글만 수정할 수 있습니다.");
      return;
    }

    state.editingPostId = post.id;
    state.selectedFile = null;
    state.existingImageUrl = post.imageUrl || "";
    state.existingImageMeta = post.imageMeta || null;
    revokePreviewObjectUrl();

    dom.postIdInput.value = post.id;
    dom.formModalTitle.textContent = "게시글 수정";
    dom.postTitleInput.value = post.title;
    dom.postContentInput.value = post.content;
    dom.imageFileInput.value = "";
    setUploadProgress(false);
    setSubmittingState(false, "수정 완료");
    clearFormError();
    updateTitleCharCount();
    updateImagePreviewUI();

    closeModal(dom.detailModal);
    openModal(dom.formModal);
    dom.postTitleInput.focus();
  }

  async function handleFormSubmit(event) {
    event.preventDefault();
    if (state.isSubmitting) return;
    clearFormError();

    const title = dom.postTitleInput.value.trim();
    const content = dom.postContentInput.value.trim();
    const defaultBtnLabel = state.editingPostId ? "수정 완료" : "게시글 등록";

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

    setSubmittingState(true, state.selectedFile ? "업로드 중..." : "저장 중...");

    try {
      let imageUrl = state.existingImageUrl;
      let imageMeta = state.existingImageMeta;

      if (state.selectedFile) {
        setUploadProgress(true, 0, "이미지 업로드 준비 중...");
        const uploaded = await App.mediaService.uploadImage(state.selectedFile, (percent) => {
          setUploadProgress(true, percent, `이미지 업로드 중... ${percent}%`);
        });
        imageUrl = uploaded.imageUrl;
        imageMeta = uploaded.imageMeta;
        // 업로드 완료 후 Firestore 저장이 실패해도 재시도 시 중복 업로드를 막기 위해 상태 반영
        state.existingImageUrl = imageUrl;
        state.existingImageMeta = imageMeta;
        state.selectedFile = null;
        revokePreviewObjectUrl();
        dom.imageFileInput.value = "";
        setUploadProgress(true, 100, "게시글 저장 중...");
        dom.formSubmitBtn.textContent = "저장 중...";
      }

      const postPayload = {
        title,
        content,
        imageUrl,
        imageMeta,
      };

      if (state.editingPostId) {
        const updatedId = state.editingPostId;
        await App.postService.updatePost(updatedId, postPayload);
        setSubmittingState(false, defaultBtnLabel);
        setUploadProgress(false);
        closeModal(dom.formModal);
        await loadAndRenderPosts();
        showToast("게시글이 수정되었습니다.");
        await openDetailView(updatedId);
      } else {
        await App.postService.createPost(postPayload);
        setSubmittingState(false, defaultBtnLabel);
        setUploadProgress(false);
        closeModal(dom.formModal);
        await loadAndRenderPosts();
        showToast("새 게시글이 등록되었습니다.");
      }
    } catch (error) {
      console.error(error);
      if (error && error.code === "permission-denied") {
        showFormError("권한이 없거나 Firestore 보안 규칙에 의해 저장이 거부되었습니다. 로그인 상태와 규칙을 확인해 주세요.");
      } else {
        showFormError(
          (error && error.message) || "저장 중 오류가 발생했습니다. 다시 시도해 주세요."
        );
      }
    } finally {
      setUploadProgress(false);
      setSubmittingState(false, defaultBtnLabel);
    }
  }

  /* ------------------------------------------------------------------------
     Delete Flow
     ------------------------------------------------------------------------ */
  function openDeleteConfirm() {
    if (!state.activePostId) return;
    const activePost = state.posts.find((item) => item.id === state.activePostId);
    if (!App.authService.canModifyPost(activePost)) {
      showToast("본인이 작성한 게시글만 삭제할 수 있습니다.");
      return;
    }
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
      if (error && error.code === "permission-denied") {
        showToast("삭제 권한이 없습니다. 본인이 작성한 게시글만 삭제할 수 있습니다.");
      } else {
        showToast((error && error.message) || "삭제 중 오류가 발생했습니다.");
      }
    }
  }

  /* ------------------------------------------------------------------------
     Event Binding & Initialization
     ------------------------------------------------------------------------ */
  function bindEvents() {
    dom.openLoginBtn.addEventListener("click", () => openAuthModal("login"));
    dom.openSignupBtn.addEventListener("click", () => openAuthModal("signup"));
    dom.logoutBtn.addEventListener("click", handleLogout);

    dom.authTabLogin.addEventListener("click", () => setAuthMode("login"));
    dom.authTabSignup.addEventListener("click", () => setAuthMode("signup"));
    dom.authSwitchBtn.addEventListener("click", () => {
      setAuthMode(state.authMode === "login" ? "signup" : "login");
    });
    dom.authForm.addEventListener("submit", handleAuthSubmit);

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

    dom.imageFileInput.addEventListener("change", (event) => {
      const file = event.target.files && event.target.files[0];
      handleFileSelected(file);
    });
    dom.removeImageBtn.addEventListener("click", handleRemoveImage);

    dom.imageDropZone.addEventListener("click", () => {
      if (!state.isSubmitting) {
        dom.imageFileInput.click();
      }
    });
    dom.imageDropZone.addEventListener("dragover", (event) => {
      event.preventDefault();
      if (!state.isSubmitting) {
        dom.imageDropZone.classList.add("is-dragover");
      }
    });
    dom.imageDropZone.addEventListener("dragleave", () => {
      dom.imageDropZone.classList.remove("is-dragover");
    });
    dom.imageDropZone.addEventListener("drop", (event) => {
      event.preventDefault();
      dom.imageDropZone.classList.remove("is-dragover");
      if (state.isSubmitting) return;
      const file = event.dataTransfer && event.dataTransfer.files && event.dataTransfer.files[0];
      handleFileSelected(file);
    });

    // 모달 닫기 버튼
    document.querySelectorAll("[data-close-modal]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const targetId = btn.dataset.closeModal;
        const modal = document.getElementById(targetId);
        if (modal) closeModal(modal);
      });
    });

    // 배경 클릭으로 모달 닫기
    [dom.detailModal, dom.formModal, dom.confirmModal, dom.authModal].forEach((modal) => {
      modal.addEventListener("click", (event) => {
        if (event.target === modal) {
          closeModal(modal);
        }
      });
    });

    // ESC 키로 최상단 모달 닫기
    document.addEventListener("keydown", (event) => {
      if (event.key !== "Escape") return;
      if (!dom.authModal.hidden) {
        closeModal(dom.authModal);
      } else if (!dom.confirmModal.hidden) {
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
    bindEvents();
    renderAuthUI(App.authService.getCurrentUser());
    App.authService.onAuthStateChanged(handleAuthStateChanged);
    await loadAndRenderPosts();
  }

  document.addEventListener("DOMContentLoaded", init);
})(window);
