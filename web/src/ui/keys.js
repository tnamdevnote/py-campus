// True while the user is typing somewhere (chat, problem box, code editor),
// so shortcuts like H, B, Space and the arrows leave the keys alone.
export const isTyping = () => {
  const el = document.activeElement;
  return !!el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.isContentEditable);
};
