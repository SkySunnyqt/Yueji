window.yuejiBack = function () {
  const dialogs = document.querySelectorAll('dialog[open]');
  const top = dialogs[dialogs.length - 1];
  if (!top) return false;
  const menu = top.querySelector('div:not([hidden]) .food-trigger[aria-expanded=true]');
  if (menu && menu.getClientRects().length) menu.click();
  else top.dispatchEvent(new Event('cancel', {cancelable:true}));
  return true;
};
