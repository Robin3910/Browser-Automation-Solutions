/**
 * Content Script 消息入口：只响应来自本扩展的消息，所有 DOM 操作在此执行。
 */
import type { ExtMessage } from '../shared/messages';
import {
  collectCards,
  detectState,
  scrollOnce,
  scrollToTop,
  executeAction,
  executeFollow,
  selectFavoriteFolder,
  publishComment,
  navigateToAuthor,
  navigateBack,
  openNote,
  closeNote,
  handleExecuteBatch,
} from './dom';
import {
  collectCommenters,
  scrollComments,
  collectProfile,
  openProfile,
  followOnProfile,
  likeProfilePost,
  goBack,
} from './lead-dom';
import { imageUrlToDataUrl } from '../../../src/vision';

chrome.runtime.onMessage.addListener((msg: ExtMessage, _sender, sendResponse) => {
  void (async () => {
    try {
      switch (msg.type) {
        case 'PING':
          sendResponse({ ok: true, state: detectState(), url: location.href });
          break;
        case 'COLLECT_CARDS':
          sendResponse(collectCards());
          break;
        case 'DETECT_STATE':
          sendResponse({ state: detectState() });
          break;
        case 'SCROLL_ONCE':
          await scrollOnce(msg.pauseMs);
          sendResponse({ ok: true });
          break;
        case 'SCROLL_TO_TOP':
          scrollToTop();
          sendResponse({ ok: true });
          break;
        case 'EXECUTE_ACTION': {
          if (msg.action === 'follow') { sendResponse({ outcome: 'failed', failureReason: 'follow 需单独走作者主页流程' }); break; }
          sendResponse(await executeAction(msg.action, msg.title, ''));
          break;
        }
        case 'CONNECT_NOTE': {
          if (!msg.href) { sendResponse({ ok: false, error: '卡片无作者主页链接' }); break; }
          location.href = new URL(msg.href, location.href).href;
          sendResponse({ ok: true });
          break;
        }
        case 'OPEN_NOTE': {
          sendResponse(await openNote(msg.title ?? '', msg.href));
          break;
        }
        case 'NAVIGATE_BACK':
          sendResponse({ ok: await closeNote() });
          break;
        case 'SELECT_FOLDER':
          sendResponse({ ok: selectFavoriteFolder(msg.folder) });
          break;
        case 'EXECUTE_BATCH': {
          const actions = Array.isArray(msg.actions)
            ? msg.actions.map((a) => ({ action: a.action, text: a.text }))
            : [];
          sendResponse(await handleExecuteBatch({ actions, title: msg.title, authorName: msg.authorName, comment: msg.comment }));
          break;
        }
        case 'EXECUTE_FOLLOW':
          sendResponse(await executeFollow(msg.name));
          break;
        case 'FETCH_IMAGE': {
          const dataUrl = await imageUrlToDataUrl(msg.url);
          sendResponse({ dataUrl, bytes: dataUrl ? Math.round(dataUrl.length * 0.75) : 0 });
          break;
        }
        case 'PUBLISH_COMMENT':
          sendResponse(await publishComment(msg.draft));
          break;
        // ---- 线索挖掘 ----
        case 'LEAD_COLLECT_COMMENTERS':
          sendResponse({ commenters: collectCommenters() });
          break;
        case 'LEAD_SCROLL_COMMENTS':
          await scrollComments(msg.pauseMs);
          sendResponse({ ok: true });
          break;
        case 'LEAD_COLLECT_PROFILE':
          sendResponse({ profile: collectProfile(msg.maxPosts) });
          break;
        case 'LEAD_OPEN_PROFILE':
          sendResponse(openProfile(msg.href));
          break;
        case 'LEAD_FOLLOW':
          sendResponse(await followOnProfile(msg.nickname));
          break;
        case 'LEAD_LIKE_POST':
          sendResponse(await likeProfilePost(msg.index));
          break;
        case 'LEAD_GO_BACK':
          goBack();
          sendResponse({ ok: true });
          break;
        default:
          sendResponse({ ok: false, error: `未知消息: ${(msg as { type: string }).type}` });
      }
    } catch (err) {
      sendResponse({ ok: false, error: (err as Error).message });
    }
  })();
  return true; // 异步响应
});
