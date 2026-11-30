"use strict";

const get = id => document.getElementById(id);
const seedNames = ["Kim Minsoo", "Kang Hojun", "Darrell Steward", "Wade Warren", "Leslie Alexander", "Jacob Jones", "Eleanor Pena", "Cody Fisher"];
const baseContacts = seedNames.map((name, index) => ({
  id: String(index + 1), name,
  phone: index === 1 ? "010-8765-4321" : "010-1234-5678",
  email: index === 0 ? "minsoo@gmail.com" : "",
  address: index === 0 ? "Seoul, South Korea" : "",
  group: index < 2 ? "A" : "B",
  image: index + 1
}));
const storageKey = "untitled-iphone17-contacts-v1";
const heights = [79, 81, 68, 72, 81, 84, 82, 84];
let contacts = baseContacts;
try {
  const saved = JSON.parse(localStorage.getItem(storageKey));
  if (Array.isArray(saved)) contacts = saved;
} catch {
  // The prototype can run with in-memory data when storage is unavailable.
}
let selectedId;
let editing = false;

function icon(file, className = "") {
  const image = document.createElement("img");
  image.src = "assets/" + file;
  image.alt = "";
  image.className = className;
  return image;
}

function avatar(contact, view = "list") {
  if (contact.image) {
    const file = contact.image === 1 && view !== "list"
      ? view + "-imgEllipse1.png"
      : "list-imgEllipse" + contact.image + ".png";
    return icon(file, "avatar");
  }
  const initials = document.createElement("span");
  initials.className = "avatar";
  initials.textContent = contact.name.split(/\s+/).slice(0, 2).map(word => [...word][0]).join("").toUpperCase();
  return initials;
}

function persist() {
  try {
    localStorage.setItem(storageKey, JSON.stringify(contacts));
    return "";
  } catch {
    return " Browser storage is unavailable. Changes last until this page closes.";
  }
}

function open(screen) {
  document.querySelectorAll(".phone > section").forEach(section => { section.hidden = section.id !== screen; });
  window.scrollTo(0, 0);
  const heading = get(screen).querySelector("h1");
  heading.tabIndex = -1;
  heading.focus({ preventScroll: true });
}

function digits(value) {
  return value.replace(/[^\d+]/g, "");
}

function renderList() {
  const query = get("search").value.trim().toLowerCase();
  const groups = new Map();
  for (const contact of contacts) {
    if (query && !contact.name.toLowerCase().includes(query) &&
        !(digits(query) && digits(contact.phone).includes(digits(query)))) continue;
    if (!groups.has(contact.group)) groups.set(contact.group, []);
    groups.get(contact.group).push(contact);
  }
  get("rows").replaceChildren();
  get("alphabet").replaceChildren();
  const headings = new Map();
  for (const [group, entries] of [...groups].sort(([a], [b]) => a.localeCompare(b))) {
    const title = document.createElement("h2");
    title.className = "group";
    title.textContent = group;
    headings.set(group, title);
    get("rows").append(title);
    entries.forEach((contact, index) => {
      const button = document.createElement("button");
      button.className = "contact";
      button.style.setProperty("--height", (heights[contact.image - 1] ?? 80) + "px");
      const info = document.createElement("span");
      info.className = "person";
      const name = document.createElement("span");
      const phone = document.createElement("span");
      name.textContent = contact.name;
      phone.textContent = contact.phone;
      phone.className = "number";
      info.append(name, phone);
      const suffix = ["", "1", "3", "2", "4", "5", "6", "7"][contact.image - 1] ?? "";
      button.append(avatar(contact), info, icon("list-imgAkarIconsChevronLeft" + suffix + ".svg", "chevron"));
      if (index < entries.length - 1) button.append(icon("list-imgLine1.svg", "divider"));
      button.addEventListener("click", () => showDetail(contact.id));
      get("rows").append(button);
    });
  }
  if (!groups.size) {
    const empty = document.createElement("p");
    empty.className = "empty";
    empty.textContent = "No contacts found.";
    get("rows").append(empty);
    return;
  }
  const indexLetters = [..."AABCDEFGHIJKLMNOPQRSTUVWXYZ A".replace(/ /g, "")];
  if (groups.has("#")) indexLetters.push("#");
  for (const letter of indexLetters) {
    const button = document.createElement("button");
    const heading = headings.get(letter);
    button.textContent = letter;
    button.disabled = !heading;
    if (heading) button.addEventListener("click", () => heading.scrollIntoView({ block: "start" }));
    get("alphabet").append(button);
  }
}

function showDetail(id) {
  const contact = contacts.find(entry => entry.id === id);
  if (!contact) return;
  selectedId = id;
  const number = digits(contact.phone);
  get("avatar").replaceChildren(avatar(contact, "detail"));
  get("name").textContent = contact.name;
  get("phone").textContent = "Mobile:" + contact.phone;
  get("phone").href = get("call").href = "tel:" + number;
  get("message").href = "sms:" + number;
  get("email").textContent = "Email:" + contact.email;
  get("email").href = "mailto:" + contact.email;
  get("email-info").hidden = !contact.email;
  get("address").textContent = "Address:" + contact.address;
  get("address-info").hidden = !contact.address;
  open("detail");
}

function openForm(contact) {
  editing = Boolean(contact);
  get("form-screen").classList.toggle("editing", editing);
  get("form-title").textContent = editing ? "Edit Contact" : "Add Contact";
  get("form-back").hidden = !editing;
  for (const field of ["name", "phone", "email", "address"]) {
    get("form").elements[field].value = contact?.[field] ?? "";
  }
  open("form-screen");
}

function cancelForm() {
  if (editing) showDetail(selectedId);
  else open("list");
}

get("form").addEventListener("submit", event => {
  event.preventDefault();
  const values = Object.fromEntries(Array.from(new FormData(event.currentTarget), ([key, value]) => [key, value.trim()]));
  if (!values.name || !/\d/.test(values.phone)) {
    get("status").textContent = "Enter a name and a phone number.";
    event.currentTarget.elements[!values.name ? "name" : "phone"].focus();
    return;
  }
  if (editing) {
    contacts = contacts.map(contact => contact.id === selectedId ? { ...contact, ...values } : contact);
  } else {
    selectedId = globalThis.crypto?.randomUUID?.() ?? String(Date.now());
    const firstLetter = values.name[0].toUpperCase();
    const group = /^[A-Z]$/.test(firstLetter) ? firstLetter : "#";
    contacts = [...contacts, { id: selectedId, ...values, group }];
  }
  const storageNotice = persist();
  renderList();
  showDetail(selectedId);
  get("status").textContent = "Contact saved." + storageNotice;
});

get("confirm-delete").addEventListener("click", () => {
  contacts = contacts.filter(contact => contact.id !== selectedId);
  const storageNotice = persist();
  selectedId = undefined;
  renderList();
  open("list");
  get("status").textContent = "Contact deleted." + storageNotice;
});
get("search").addEventListener("input", renderList);
get("add").addEventListener("click", () => openForm());
get("edit").addEventListener("click", () => openForm(contacts.find(contact => contact.id === selectedId)));
get("cancel-form").addEventListener("click", cancelForm);
get("form-back").addEventListener("click", cancelForm);
get("remove").addEventListener("click", () => {
  const contact = contacts.find(entry => entry.id === selectedId);
  if (!contact) return;
  get("delete-avatar").replaceChildren(avatar(contact, "delete"));
  get("delete-name").textContent = contact.name;
  open("delete");
});
document.querySelectorAll("[data-back]").forEach(button => {
  button.addEventListener("click", () => open(button.dataset.back));
});

get("add").append(icon("list-imgAkarIconsCirclePlusFill.svg"));
get("search-icon").append(icon("list-imgAntDesignSearchOutlined.svg"));
get("detail").querySelector(".left").append(icon("detail-imgAkarIconsChevronLeft.svg"));
get("edit").append(icon("detail-imgGroup.svg"));
get("phone-info").firstElementChild.append(icon("detail-imgBasilPhoneSolid.svg"));
get("email-info").firstElementChild.append(icon("detail-imgGriddyIconsEmailFilled.svg"));
get("address-info").firstElementChild.append(icon("detail-imgAntDesignHomeFilled.svg"));
get("call").prepend(icon("detail-imgAkarIconsPhone.svg"));
get("message").prepend(icon("detail-imgBoxiconsMessage.svg"));
get("remove").prepend(icon("detail-imgCodiconTrash.svg"));
get("form-back").append(icon("edit-imgAkarIconsChevronLeft.svg"));
get("delete").querySelector(".left").append(icon("delete-imgAkarIconsChevronLeft.svg"));
get("warning").append(icon("delete-imgAtIconsDanger.svg"));
const inputIcons = ["imgBoxiconsUserFilled", "imgBasilPhoneSolid", "imgGriddyIconsEmailFilled", "imgCooliconsMapPinFillSharp"];
get("form").querySelectorAll(".fields i").forEach((slot, index) => slot.append(icon("add-" + inputIcons[index] + ".svg")));
renderList();
