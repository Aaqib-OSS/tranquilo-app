// The account dialog: email sign-in while signed out, the signed-in address
// and a sign-out button once signed in. Same lazy <body> singleton as
// TranquiloNewsletterModal.ts, opened by any [data-open-account] element.
import { requestSignInLink } from "../app/accountAuth";
import { t, tHtml } from "../i18n/index";
import { fieldWrap, isValidEmail } from "../utils/formValidation";
import { on } from "../utils/on";

function dialogHtml(): string {
  return `<div class="support-dialog-inner" role="document">
<button type="button" class="support-dialog-close" data-account-close aria-label="${tHtml("account.close")}">&times;</button>
<div id="accountSignedOut">
<h2 id="accountDialogTitle" class="support-dialog-title">${tHtml("account.signIn.title")}</h2>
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
<div id="accountSignedIn" style="display:none;">
<h2 class="support-dialog-title">${tHtml("account.signedIn.title")}</h2>
<p class="support-dialog-body" id="accountSignedInAs"></p>
<button class="btn-primary block" type="button" id="accountSignOutBtn">${tHtml("account.signOut")}</button>
</div>
</div>`;
}

let dialog: HTMLDivElement | null = null;
let lastFocused: Element | null = null;
let signedInEmail: string | null = null;
let signOutHandler: () => void = () => {};

function el<T extends HTMLElement>(id: string): T {
  return dialog?.querySelector(`#${id}`) as T;
}

function render(): void {
  if (!dialog) return;
  el("accountSignedOut").style.display = signedInEmail ? "none" : "";
  el("accountSignedIn").style.display = signedInEmail ? "" : "none";
  el("accountSignedInAs").textContent = signedInEmail
    ? t("account.signedIn.as", { email: signedInEmail })
    : "";
  dialog.setAttribute(
    "aria-labelledby",
    signedInEmail ? "accountSignedInAs" : "accountDialogTitle",
  );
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
  dialog.innerHTML = dialogHtml();
  document.body.appendChild(dialog);

  on(dialog, (e) => {
    if (e.target === dialog) closeAccountDialog();
  });
  const closeBtn = dialog.querySelector("[data-account-close]");
  if (closeBtn) on(closeBtn, closeAccountDialog);
  wireForm(el<HTMLFormElement>("accountForm"));
  on(el("accountSignOutBtn"), () => {
    closeAccountDialog();
    signOutHandler();
  });
  return dialog;
}

export function openAccountDialog(): void {
  const d = ensureDialog();
  render();
  lastFocused = document.activeElement;
  d.classList.add("open");
  d.setAttribute("aria-hidden", "false");
  const first = signedInEmail
    ? el<HTMLElement>("accountSignOutBtn")
    : el<HTMLElement>("accountEmail");
  first?.focus();
}

export function closeAccountDialog(): void {
  if (!dialog) return;
  dialog.classList.remove("open");
  dialog.setAttribute("aria-hidden", "true");
  if (lastFocused instanceof HTMLElement) lastFocused.focus();
}

export function setAccountUser(email: string | null): void {
  signedInEmail = email;
  render();
  for (const btn of document.querySelectorAll("[data-open-account]")) {
    btn.classList.toggle("active", email !== null);
  }
}

export function onAccountSignOut(handler: () => void): void {
  signOutHandler = handler;
}

on(document, "keydown", (e) => {
  if (e.key === "Escape" && dialog?.classList.contains("open")) {
    closeAccountDialog();
  }
});

on(document, "click", (e) => {
  const target = e.target as HTMLElement | null;
  if (target?.closest("[data-open-account]")) openAccountDialog();
});
