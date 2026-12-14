/**
 * 扩展 DOM 逻辑测试入口。
 * 用单一命名空间对象导出，避免 esbuild iife+globalName 的重导出循环问题。
 */
import {
  collectCards, detectState, parseFeedCard, scrollOnce,
  executeAction, executeFollow, selectFavoriteFolder,
  openNote, closeNote, publishComment, executeBatch,
} from '../content/dom';

export const api = {
  collectCards, detectState, parseFeedCard, scrollOnce,
  executeAction, executeFollow, selectFavoriteFolder,
  openNote, closeNote, publishComment, executeBatch,
};
