// The account dialog: email sign-in while signed out. Same lazy <body>
// singleton as TranquiloNewsletterModal.ts. Any [data-open-account] element
// opens it while signed out, and runs onSignedInOpen()'s handler once signed
// in.
import { requestSignInLink } from "../app/accountAuth";
import { t, tHtml } from "../i18n/index";
import { fieldWrap, isValidEmail } from "../utils/formValidation";
import { on } from "../utils/on";

function dialogHtml(): string {
  return `<div class="support-dialog-inner" role="document">
<button type="button" class="support-dialog-close" data-account-close aria-label="${tHtml("account.close")}">&times;</button>
<h2 id="accountDialogTitle" class="support-dialog-title">${tHtml("account.signIn.title")}</h2>
<div id="accountRequest">
<p class="support-dialog-body">${tHtml("account.signIn.body")}</p>
<form class="mkt-form" id="accountForm" novalidate>
<div class="field" data-field="accountEmail">
<label for="accountEmail">${tHtml("form.email")}</label>
<input type="email" id="accountEmail" name="accountEmail" autocomplete="email" placeholder="${tHtml("form.emailPlaceholder")}">
<div class="error-msg">${tHtml("form.emailInvalid")}</div>
</div>
<button class="btn-primary block" type="submit" id="accountSubmitBtn">${tHtml("account.signIn.submit")}</button>
<p class="submit-error-msg" id="accountErrorMsg"></p>
</form>
<p class="form-note" id="accountSent" style="display:none;">${tHtml("account.signIn.sent")}</p>
</div>
<div id="accountConfirm" style="display:none;">
<p class="support-dialog-body">${tHtml("account.confirm.body")}</p>
<button class="btn-primary block" type="button" id="accountConfirmBtn">${tHtml("account.confirm.submit")}</button>
</div>
</div>`;
}

let dialog: HTMLDivElement | null = null;
let lastFocused: Element | null = null;
let signedIn = false;
let signedInOpenHandler: () => void = () => {};
let settleConfirm: ((confirmed: boolean) => void) | null = null;

function el<T extends HTMLElement>(id: string): T {
  return dialog?.querySelector(`#${id}`) as T;
}

function wireForm(form: HTMLFormElement): void {
  const emailInput = el<HTMLInputElement>("accountEmail");
  const submitBtn = el<HTMLButtonElement>("accountSubmitBtn");
  const errorMsg = el<HTMLElement>("accountErrorMsg");
  const sent = el<HTMLElement>("accountSent");

  on(form, "submit", async (e) => {
    e.preventDefault();
    const wrap = fieldWrap(form, "accountEmail");
    const email = emailInput.value.trim();
    const valid = isValidEmail(email);
    wrap?.classList.toggle("error", !valid);
    if (!valid) return;

    errorMsg.classList.remove("show");
    submitBtn.disabled = true;
    submitBtn.textContent = t("account.signIn.sending");
    const outcome = await requestSignInLink(email);
    submitBtn.disabled = false;
    submitBtn.textContent = t("account.signIn.submit");
    if (outcome === "sent") {
      form.style.display = "none";
      sent.style.display = "block";
    } else if (outcome === "invalid") {
      wrap?.classList.add("error");
    } else {
      errorMsg.textContent =
        outcome === "limited" ? t("account.signIn.limited") : t("form.error");
      errorMsg.classList.add("show");
    }
  });
}

function ensureDialog(): HTMLDivElement {
  if (dialog) return dialog;
  dialog = document.createElement("div");
  dialog.className = "support-dialog";
  dialog.id = "accountDialog";
  dialog.setAttribute("role", "dialog");
  dialog.setAttribute("aria-modal", "true");
  dialog.setAttribute("aria-hidden", "true");
  dialog.setAttribute("aria-labelledby", "accountDialogTitle");
  dialog.innerHTML = dialogHtml();
  document.body.appendChild(dialog);

  on(dialog, (e) => {
    if (e.target === dialog) closeAccountDialog();
  });
  const closeBtn = dialog.querySelector("[data-account-close]");
  if (closeBtn) on(closeBtn, closeAccountDialog);
  wireForm(el<HTMLFormElement>("accountForm"));
  on(el<HTMLButtonElement>("accountConfirmBtn"), () => {
    endConfirm(true);
    closeAccountDialog();
  });
  return dialog;
}

function endConfirm(confirmed: boolean): void {
  settleConfirm?.(confirmed);
  settleConfirm = null;
}

function showView(confirming: boolean): void {
  el<HTMLElement>("accountRequest").style.display = confirming ? "none" : "";
  el<HTMLElement>("accountConfirm").style.display = confirming ? "" : "none";
  el<HTMLElement>("accountDialogTitle").textContent = t(
    confirming ? "account.confirm.title" : "account.signIn.title",
  );
}

function showDialog(d: HTMLDivElement): void {
  lastFocused = document.activeElement;
  d.classList.add("open");
  d.setAttribute("aria-hidden", "false");
}

export function openAccountDialog(): void {
  const d = ensureDialog();
  showView(false);
  showDialog(d);
  el<HTMLElement>("accountEmail")?.focus();
}

// Resolves true only when the visitor presses the button.
export function confirmSignIn(): Promise<boolean> {
  const d = ensureDialog();
  showView(true);
  showDialog(d);
  el<HTMLElement>("accountConfirmBtn")?.focus();
  return new Promise((resolve) => {
    settleConfirm = resolve;
  });
}

export function closeAccountDialog(): void {
  if (!dialog) return;
  endConfirm(false);
  dialog.classList.remove("open");
  dialog.setAttribute("aria-hidden", "true");
  if (lastFocused instanceof HTMLElement) lastFocused.focus();
}

export function setAccountSignedIn(on: boolean): void {
  signedIn = on;
  if (on) closeAccountDialog();
}

export function onSignedInOpen(handler: () => void): void {
  signedInOpenHandler = handler;
}

on(document, "keydown", (e) => {
  if (e.key === "Escape" && dialog?.classList.contains("open")) {
    closeAccountDialog();
  }
});

on(document, "click", (e) => {
  const target = e.target as HTMLElement | null;
  if (!target?.closest("[data-open-account]")) return;
  if (signedIn) signedInOpenHandler();
  else openAccountDialog();
});
