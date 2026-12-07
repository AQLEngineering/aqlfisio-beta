(() => {
  const button = document.currentScript?.previousElementSibling;
  if (!(button instanceof HTMLAnchorElement) || typeof HTMLDialogElement === "undefined") return;
  const url = new URL(button.href);
  if (url.origin !== new URL(document.currentScript.src).origin) return;
  button.addEventListener("click", event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    const dialog = document.createElement("dialog");
    dialog.setAttribute("aria-label","Marcar consulta");
    dialog.style.cssText="padding:0;border:1px solid #d5e0e2;border-radius:20px;width:min(680px,94vw);max-width:94vw;background:#eff4f5;box-shadow:0 20px 80px #102f3940";
    const close = document.createElement("button");
    close.type="button";close.textContent="×";close.setAttribute("aria-label","Fechar formulário");
    close.style.cssText="display:block;margin:8px 12px 0 auto;width:44px;height:44px;border:0;border-radius:50%;background:white;color:#203a42;font:26px system-ui;cursor:pointer";
    const frame=document.createElement("iframe");frame.title="Pedido de marcação";frame.src=url.href;
    frame.style.cssText="display:block;width:100%;height:min(72vh,680px);border:0";
    close.onclick=()=>dialog.close();
    dialog.addEventListener("close",()=>{dialog.remove();button.focus()},{once:true});
    dialog.append(close,frame);document.body.append(dialog);dialog.showModal();
  });
})();
