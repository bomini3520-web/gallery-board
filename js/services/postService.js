/**
 * postService.js
 * 게시글 CRUD 서비스 (저장소: Firebase Firestore, 컬렉션 "posts").
 * 함수 시그니처는 기존(Local Storage 버전)과 동일하게 유지합니다.
 *
 * 문서 필드: title, content, imageUrl, imageMeta, author, createdAt, updatedAt
 * createdAt/updatedAt은 서버 시간(Timestamp)으로 저장하고, UI에는 ISO 문자열로 변환해 전달합니다.
 */
(function (global) {
  const App = (global.GalleryApp = global.GalleryApp || {});
  const COLLECTION = "posts";

  function _col() {
    return App.firebase.db.collection(COLLECTION);
  }

  function _toIso(value) {
    if (value && typeof value.toDate === "function") return value.toDate().toISOString();
    if (typeof value === "string") return value;
    return new Date().toISOString();
  }

  function _fromDoc(doc) {
    const data = doc.data();
    return {
      id: doc.id,
      title: data.title,
      content: data.content,
      imageUrl: data.imageUrl || "",
      imageMeta: data.imageMeta || null,
      author: data.author || null,
      createdAt: _toIso(data.createdAt),
      updatedAt: _toIso(data.updatedAt),
    };
  }

  /** 전체 게시글 목록 조회 (최신순) */
  async function getPosts() {
    const snapshot = await _col().orderBy("createdAt", "desc").get();
    return snapshot.docs.map(_fromDoc);
  }

  /** 단건 게시글 조회 */
  async function getPostById(id) {
    const doc = await _col().doc(id).get();
    return doc.exists ? _fromDoc(doc) : null;
  }

  /** 게시글 생성 */
  async function createPost({ title, content, imageUrl, imageMeta }) {
    const currentUser = App.authService.getCurrentUser();
    if (!currentUser || !currentUser.uid) {
      throw new Error("로그인한 사용자만 게시글을 작성할 수 있습니다.");
    }

    const ts = firebase.firestore.FieldValue.serverTimestamp();
    const cleanTitle = title.trim();
    const cleanImageUrl = typeof imageUrl === "string" ? imageUrl.trim() : "";
    const cleanImageMeta = cleanImageUrl
      ? imageMeta || { source: "cloudinary", publicId: null, alt: cleanTitle }
      : null;

    const payload = {
      title: cleanTitle,
      content: content.trim(),
      imageUrl: cleanImageUrl,
      imageMeta: cleanImageMeta,
      author: {
        uid: currentUser.uid,
        displayName: currentUser.displayName,
        email: currentUser.email || "",
      },
      createdAt: ts,
      updatedAt: ts,
    };

    const ref = await _col().add(payload);
    return getPostById(ref.id);
  }

  /** 게시글 수정 */
  async function updatePost(id, { title, content, imageUrl, imageMeta }) {
    const currentUser = App.authService.getCurrentUser();
    if (!currentUser || !currentUser.uid) {
      throw new Error("로그인이 필요합니다.");
    }

    const ref = _col().doc(id);
    const doc = await ref.get();
    if (!doc.exists) {
      throw new Error("수정할 게시글을 찾을 수 없습니다.");
    }

    if (!App.authService.canModifyPost(_fromDoc(doc))) {
      throw new Error("본인이 작성한 게시글만 수정할 수 있습니다.");
    }

    const cleanTitle = title.trim();
    const cleanImageUrl = typeof imageUrl === "string" ? imageUrl.trim() : "";
    const cleanImageMeta = cleanImageUrl
      ? imageMeta || doc.data().imageMeta || { source: "cloudinary", publicId: null, alt: cleanTitle }
      : null;

    await ref.update({
      title: cleanTitle,
      content: content.trim(),
      imageUrl: cleanImageUrl,
      imageMeta: cleanImageMeta,
      updatedAt: firebase.firestore.FieldValue.serverTimestamp(),
    });
    return getPostById(id);
  }

  /** 게시글 삭제 */
  async function deletePost(id) {
    const currentUser = App.authService.getCurrentUser();
    if (!currentUser || !currentUser.uid) {
      throw new Error("로그인이 필요합니다.");
    }

    const ref = _col().doc(id);
    const doc = await ref.get();
    if (!doc.exists) {
      throw new Error("삭제할 게시글을 찾을 수 없습니다.");
    }

    if (!App.authService.canModifyPost(_fromDoc(doc))) {
      throw new Error("본인이 작성한 게시글만 삭제할 수 있습니다.");
    }

    await ref.delete();
    return true;
  }

  App.postService = { getPosts, getPostById, createPost, updatePost, deletePost };
})(window);
