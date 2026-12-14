const STORAGE_KEY = "pitlane-service-jobs-india-v1";
const statuses = ["In progress", "Awaiting parts", "Ready for pickup", "Completed"];
function localDateString(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function dateOffset(days) {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return localDateString(date);
}

const demoJobs = [
  { id: "SV-1048", customer: "Aarav Sharma", phone: "+91 98765 43210", vehicle: "2022 Maruti Suzuki Baleno", plate: "MH 12 AB 1234", service: "Oil change", date: dateOffset(0), notes: "Routine 30,000 km service", amount: 2499, status: "In progress" },
  { id: "SV-1047", customer: "Kavya Patel", phone: "+91 98220 77881", vehicle: "2021 Hyundai Creta", plate: "GJ 01 CD 5678", service: "Brake inspection", date: dateOffset(0), notes: "Squeaking noise from front brakes", amount: 3899, status: "Awaiting parts" },
  { id: "SV-1046", customer: "Rohan Verma", phone: "+91 99931 44012", vehicle: "2023 Tata Nexon", plate: "DL 8C EF 9012", service: "Engine diagnostics", date: dateOffset(0), notes: "Check engine warning light", amount: 2490, status: "Ready for pickup" },
  { id: "SV-1045", customer: "Ananya Iyer", phone: "+91 98410 33567", vehicle: "2020 Honda City", plate: "TN 09 GH 3456", service: "Tire replacement", date: dateOffset(-1), notes: "Replace rear tyres", amount: 12400, status: "Completed" },
  { id: "SV-1044", customer: "Arjun Mehta", phone: "+91 98190 61245", vehicle: "2022 Toyota Innova", plate: "KA 03 JK 7890", service: "General maintenance", date: dateOffset(-1), notes: "Oil and filter change", amount: 4599, status: "Completed" },
  { id: "SV-1043", customer: "Ishita Gupta", phone: "+91 99581 20458", vehicle: "2021 Mahindra XUV700", plate: "UP 16 LM 2468", service: "Brake inspection", date: dateOffset(-2), notes: "Brake pad replacement", amount: 7299, status: "In progress" }
];

const state = {
  jobs: loadJobs(),
  view: "overview",
  search: "",
  status: "all",
  toastTimer: null
};

const elements = {
  title: document.querySelector("#page-title"),
  subtitle: document.querySelector("#page-subtitle"),
  crumb: document.querySelector("#breadcrumb-current"),
  tableHeading: document.querySelector("#table-heading"),
  tableSubheading: document.querySelector("#table-subheading"),
  tableHead: document.querySelector("#table-head"),
  tableBody: document.querySelector("#table-body"),
  tableCount: document.querySelector("#table-result-count"),
  emptyState: document.querySelector("#empty-state"),
  tableSearch: document.querySelector("#table-search"),
  globalSearch: document.querySelector("#global-search"),
  statusFilter: document.querySelector("#status-filter"),
  schedulePanel: document.querySelector("#schedule-panel"),
  scheduleList: document.querySelector("#schedule-list"),
  overviewLayout: document.querySelector("#overview-layout"),
  modal: document.querySelector("#job-modal"),
  form: document.querySelector("#job-form"),
  formError: document.querySelector("#form-error"),
  toast: document.querySelector("#toast")
};

const viewCopy = {
  overview: {
    label: "Overview",
    title: 'Namaste, Rahul <span class="wave" aria-hidden="true">✦</span>',
    subtitle: "Here’s what’s happening at your workshop today.",
    tableTitle: "Recent service jobs",
    tableSubtitle: "Keep track of your workshop floor."
  },
  jobs: {
    label: "Service jobs",
    title: "Service jobs",
    subtitle: "Manage every vehicle moving through your workshop.",
    tableTitle: "All service jobs",
    tableSubtitle: "Update job status as work progresses."
  },
  vehicles: {
    label: "Vehicles",
    title: "Vehicles",
    subtitle: "A quick look at vehicles in your workshop records.",
    tableTitle: "Registered vehicles",
    tableSubtitle: "Vehicles attached to your service jobs."
  },
  customers: {
    label: "Customers",
    title: "Customers",
    subtitle: "Stay on top of customer details and service history.",
    tableTitle: "Customer directory",
    tableSubtitle: "Customers with service jobs at your workshop."
  }
};

function loadJobs() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === null) return demoJobs;
    const parsed = JSON.parse(saved);
    const requiredStrings = ["id", "customer", "phone", "vehicle", "plate", "service", "date", "notes"];
    if (!Array.isArray(parsed) || parsed.some((job) => (
      !job
      || requiredStrings.some((key) => typeof job[key] !== "string")
      || !Number.isFinite(Number(job.amount))
      || Number(job.amount) < 0
      || !statuses.includes(job.status)
    ))) {
      throw new Error("Stored job data has an unexpected format.");
    }
    return parsed;
  } catch (error) {
    console.error("Could not load saved service jobs:", error);
    window.addEventListener("DOMContentLoaded", () => showToast("Saved data could not be read. Showing sample jobs instead.", true), { once: true });
    return demoJobs;
  }
}

function saveJobs() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state.jobs));
    return true;
  } catch (error) {
    console.error("Could not save service jobs:", error);
    showToast("Changes are visible now but could not be saved in this browser.", true);
    return false;
  }
}

function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, (character) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[character]);
}

function initials(name) {
  return String(name).trim().split(/\s+/).slice(0, 2).map((part) => part[0] || "").join("").toUpperCase();
}

function avatarClass(name) {
  const colors = ["avatar-coral", "avatar-blue", "avatar-green", "avatar-yellow", "avatar-purple", "avatar-pink"];
  return colors[(String(name).charCodeAt(0) || 0) % colors.length];
}

function statusClass(status) {
  return `status-${status.toLowerCase().replaceAll(" ", "-")}`;
}

function formatCurrency(amount) {
  return new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(Number(amount) || 0);
}

function formatDate(dateString) {
  if (!dateString) return "—";
  const date = new Date(`${dateString}T12:00:00`);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("en-IN", { month: "short", day: "numeric" }).format(date);
}

function renderStats() {
  const openCount = state.jobs.filter((job) => job.status !== "Completed").length;
  const partsCount = state.jobs.filter((job) => job.status === "Awaiting parts").length;
  const readyCount = state.jobs.filter((job) => job.status === "Ready for pickup").length;
  const completedValue = state.jobs.filter((job) => job.status === "Completed").reduce((total, job) => total + (Number(job.amount) || 0), 0);
  document.querySelector("#open-jobs-value").textContent = String(openCount);
  document.querySelector("#open-jobs-note").textContent = "Jobs currently active";
  document.querySelector("#parts-value").textContent = String(partsCount);
  document.querySelector("#ready-value").textContent = String(readyCount);
  document.querySelector("#revenue-value").textContent = formatCurrency(completedValue);
  document.querySelector("#jobs-count").textContent = String(openCount);
}

function getUniqueVehicles() {
  const vehicles = new Map();
  for (const job of state.jobs) {
    const key = job.plate.trim().toUpperCase();
    if (!vehicles.has(key)) vehicles.set(key, job);
    else if (job.date > vehicles.get(key).date) vehicles.set(key, job);
  }
  return Array.from(vehicles.values());
}

function getUniqueCustomers() {
  const customers = new Map();
  for (const job of state.jobs) {
    const key = job.customer.trim().toLowerCase();
    const existing = customers.get(key);
    if (!existing || job.date > existing.date) customers.set(key, { ...job, jobCount: (existing?.jobCount || 0) + 1 });
    else existing.jobCount += 1;
  }
  return Array.from(customers.values());
}

function getRecords() {
  if (state.view === "vehicles") return getUniqueVehicles();
  if (state.view === "customers") return getUniqueCustomers();
  const jobs = [...state.jobs].sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));
  return state.view === "overview" ? jobs.slice(0, 5) : jobs;
}

function filterRecords(records) {
  const query = state.search.trim().toLowerCase();
  return records.filter((record) => {
    const matchesStatus = state.status === "all" || record.status === state.status;
    const searchable = state.view === "vehicles"
      ? `${record.vehicle} ${record.plate} ${record.customer} ${record.service}`
      : state.view === "customers"
        ? `${record.customer} ${record.phone} ${record.vehicle} ${record.plate}`
        : `${record.id} ${record.customer} ${record.phone} ${record.vehicle} ${record.plate} ${record.service} ${record.status}`;
    return matchesStatus && searchable.toLowerCase().includes(query);
  });
}

function renderTable() {
  const records = filterRecords(getRecords());
  if (state.view === "vehicles") {
    elements.tableHead.innerHTML = "<tr><th>VEHICLE</th><th>LICENSE PLATE</th><th>OWNER</th><th>LAST SERVICE</th><th>LAST VISIT</th></tr>";
    elements.tableBody.innerHTML = records.map((vehicle) => `<tr>
      <td><span class="cell-primary">${escapeHTML(vehicle.vehicle)}</span><span class="cell-secondary">${escapeHTML(vehicle.service)}</span></td>
      <td><span class="plate">${escapeHTML(vehicle.plate)}</span></td>
      <td><span class="cell-primary">${escapeHTML(vehicle.customer)}</span><span class="cell-secondary">${escapeHTML(vehicle.phone)}</span></td>
      <td><span class="status-pill ${statusClass(vehicle.status)}">${escapeHTML(vehicle.status)}</span></td>
      <td>${escapeHTML(formatDate(vehicle.date))}</td>
    </tr>`).join("");
  } else if (state.view === "customers") {
    elements.tableHead.innerHTML = "<tr><th>CUSTOMER</th><th>CONTACT</th><th>VEHICLE</th><th>JOBS</th><th>LAST VISIT</th></tr>";
    elements.tableBody.innerHTML = records.map((customer) => `<tr>
      <td><div class="customer-cell"><span class="avatar ${avatarClass(customer.customer)}">${escapeHTML(initials(customer.customer))}</span><span class="cell-primary">${escapeHTML(customer.customer)}</span></div></td>
      <td><span class="cell-primary">${escapeHTML(customer.phone || "—")}</span></td>
      <td><span class="cell-primary">${escapeHTML(customer.vehicle)}</span><span class="cell-secondary">${escapeHTML(customer.plate)}</span></td>
      <td>${escapeHTML(String(customer.jobCount))}</td>
      <td>${escapeHTML(formatDate(customer.date))}</td>
    </tr>`).join("");
  } else {
    elements.tableHead.innerHTML = "<tr><th>JOB / CUSTOMER</th><th>VEHICLE</th><th>SERVICE</th><th>STATUS</th><th>ESTIMATE</th></tr>";
    elements.tableBody.innerHTML = records.map((job) => `<tr>
      <td><div class="customer-cell"><span class="avatar ${avatarClass(job.customer)}">${escapeHTML(initials(job.customer))}</span><span><span class="cell-primary">${escapeHTML(job.customer)}</span><span class="cell-secondary">${escapeHTML(job.id)} · ${escapeHTML(formatDate(job.date))}</span></span></div></td>
      <td><span class="cell-primary">${escapeHTML(job.vehicle)}</span><span class="cell-secondary"><span class="plate">${escapeHTML(job.plate)}</span></span></td>
      <td><span class="cell-primary">${escapeHTML(job.service)}</span></td>
      <td><label class="sr-only" for="status-${escapeHTML(job.id)}">Status for ${escapeHTML(job.id)}</label><select class="status-edit ${statusClass(job.status)}" id="status-${escapeHTML(job.id)}" data-status-id="${escapeHTML(job.id)}">${statuses.map((status) => `<option${status === job.status ? " selected" : ""}>${escapeHTML(status)}</option>`).join("")}</select></td>
      <td><span class="cell-primary">${escapeHTML(formatCurrency(job.amount))}</span></td>
    </tr>`).join("");
  }
  const hasRecords = records.length > 0;
  elements.emptyState.classList.toggle("hidden", hasRecords);
  document.querySelector("table").classList.toggle("hidden", !hasRecords);
  elements.tableCount.textContent = `Showing ${records.length} ${records.length === 1 ? "record" : "records"}`;
}

function renderSchedule() {
  const today = localDateString();
  const upcoming = state.jobs
    .filter((job) => job.date >= today && job.status !== "Completed")
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(0, 3);
  elements.scheduleList.innerHTML = upcoming.length
    ? upcoming.map((job, index) => `<div class="schedule-item">
        <span class="schedule-time">${index === 0 ? "9:30" : index === 1 ? "11:00" : "1:30"}</span>
        <div class="schedule-info"><strong>${escapeHTML(job.customer)}</strong><span>${escapeHTML(job.vehicle)} · ${escapeHTML(job.plate)}</span><span class="schedule-type">${escapeHTML(job.service)}</span></div>
      </div>`).join("")
    : '<div class="schedule-empty">No upcoming drop-offs. Add a service job to get started.</div>';
}

function render() {
  const copy = viewCopy[state.view];
  elements.title.innerHTML = copy.title;
  elements.subtitle.textContent = copy.subtitle;
  elements.crumb.textContent = copy.label;
  elements.tableHeading.textContent = copy.tableTitle;
  elements.tableSubheading.textContent = copy.tableSubtitle;
  elements.schedulePanel.classList.toggle("hidden", state.view !== "overview");
  elements.overviewLayout.classList.toggle("single-column", state.view !== "overview");
  document.querySelectorAll(".nav-item").forEach((item) => item.classList.toggle("active", item.dataset.view === state.view));
  renderStats();
  renderTable();
  renderSchedule();
}

function showToast(message, isError = false) {
  window.clearTimeout(state.toastTimer);
  elements.toast.textContent = message;
  elements.toast.classList.toggle("toast-error", isError);
  elements.toast.classList.remove("hidden");
  state.toastTimer = window.setTimeout(() => elements.toast.classList.add("hidden"), 3600);
}

function openModal() {
  elements.form.reset();
  elements.formError.classList.add("hidden");
  elements.form.elements.date.value = localDateString();
  elements.form.elements.status.value = "In progress";
  elements.modal.classList.remove("hidden");
  document.body.style.overflow = "hidden";
  elements.form.elements.customer.focus();
}

function closeModal() {
  elements.modal.classList.add("hidden");
  document.body.style.overflow = "";
  document.querySelector("#new-job-button").focus();
}

function nextJobId() {
  const highest = state.jobs.reduce((max, job) => {
    const number = Number(job.id.match(/\d+$/)?.[0] || 0);
    return Math.max(max, number);
  }, 1042);
  return `SV-${highest + 1}`;
}

document.querySelectorAll("[data-view]").forEach((button) => {
  button.addEventListener("click", () => {
    state.view = button.dataset.view;
    state.search = "";
    state.status = "all";
    elements.tableSearch.value = "";
    elements.globalSearch.value = "";
    elements.statusFilter.value = "all";
    render();
  });
});

document.querySelector("#new-job-button").addEventListener("click", openModal);
document.querySelector("#schedule-add-button").addEventListener("click", openModal);
document.querySelector("#close-modal").addEventListener("click", closeModal);
document.querySelector("#cancel-modal").addEventListener("click", closeModal);
elements.modal.addEventListener("click", (event) => {
  if (event.target === elements.modal) closeModal();
});
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && !elements.modal.classList.contains("hidden")) closeModal();
  if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
    event.preventDefault();
    elements.globalSearch.focus();
  }
});

elements.tableSearch.addEventListener("input", (event) => {
  state.search = event.target.value;
  elements.globalSearch.value = state.search;
  renderTable();
});
elements.globalSearch.addEventListener("input", (event) => {
  state.search = event.target.value;
  elements.tableSearch.value = state.search;
  if (state.view === "overview") state.view = "jobs";
  render();
});
elements.statusFilter.addEventListener("change", (event) => {
  state.status = event.target.value;
  renderTable();
});

elements.tableBody.addEventListener("change", (event) => {
  const select = event.target.closest("[data-status-id]");
  if (!select) return;
  const job = state.jobs.find((entry) => entry.id === select.dataset.statusId);
  if (!job || !statuses.includes(select.value)) return;
  job.status = select.value;
  const saved = saveJobs();
  render();
  if (saved) showToast(`${job.id} updated to ${job.status}.`);
});

elements.form.addEventListener("submit", (event) => {
  event.preventDefault();
  const formData = new FormData(elements.form);
  const amountValue = formData.get("amount");
  const amount = amountValue === "" ? 0 : Number(amountValue);
  const newJob = {
    id: nextJobId(),
    customer: String(formData.get("customer")).trim(),
    phone: String(formData.get("phone")).trim(),
    vehicle: String(formData.get("vehicle")).trim(),
    plate: String(formData.get("plate")).trim().toUpperCase(),
    service: String(formData.get("service")),
    date: String(formData.get("date")),
    notes: String(formData.get("notes")).trim(),
    amount,
    status: String(formData.get("status"))
  };
  if (!Number.isFinite(amount) || amount < 0 || !statuses.includes(newJob.status)) {
    elements.formError.textContent = "Enter a valid estimate and job status.";
    elements.formError.classList.remove("hidden");
    return;
  }
  state.jobs.unshift(newJob);
  const saved = saveJobs();
  state.view = "jobs";
  state.search = "";
  state.status = "all";
  elements.tableSearch.value = "";
  elements.globalSearch.value = "";
  elements.statusFilter.value = "all";
  closeModal();
  render();
  if (saved) showToast(`${newJob.id} created for ${newJob.customer}.`);
});

document.querySelector("#help-button").addEventListener("click", () => {
  showToast("Create a job, then update its status from the Service jobs table.");
});

function showRoute(route) {
  const publicView = document.querySelector("#public-view");
  const adminView = document.querySelector("#admin-view");
  const routeViews = document.querySelectorAll(".route-view");
  if (route === "admin") {
    publicView.classList.add("hidden");
    adminView.classList.remove("hidden");
    renderAccount();
    window.scrollTo(0, 0);
    return;
  }
  adminView.classList.add("hidden");
  publicView.classList.remove("hidden");
  routeViews.forEach((view) => view.classList.add("hidden"));
  document.querySelector(`#${route}-view`)?.classList.remove("hidden");
  window.scrollTo(0, 0);
}

function renderAccount() {
  let account = null;
  try {
    account = JSON.parse(localStorage.getItem("pitlane-account") || "null");
  } catch (error) {
    console.error("Could not read account details:", error);
  }
  if (!account?.name) return;

  const name = String(account.name).trim();
  if (!name) return;
  const parts = name.split(/\s+/);
  const initials = parts.slice(0, 2).map((part) => part[0] || "").join("").toUpperCase();
  const firstName = parts[0];

  const profileAvatar = document.querySelector(".profile .avatar");
  const profileName = document.querySelector(".profile-info strong");
  if (profileAvatar) profileAvatar.textContent = initials;
  if (profileName) profileName.textContent = name;

  const greeting = document.querySelector("#page-title");
  if (greeting) greeting.innerHTML = `Namaste, ${escapeHTML(firstName)} <span class="wave" aria-hidden="true">✦</span>`;
}

document.querySelectorAll("[data-route]").forEach((control) => {
  control.addEventListener("click", () => showRoute(control.dataset.route));
});

document.querySelector("#login-form").addEventListener("submit", (event) => {
  event.preventDefault();
  const form = event.currentTarget;
  const email = form.querySelector('input[type="email"]').value.trim().toLowerCase();
  const password = form.querySelector('input[type="password"]').value;
  const error = document.querySelector("#login-error");

  let account = null;
  try {
    account = JSON.parse(localStorage.getItem("pitlane-account") || "null");
  } catch (storageError) {
    console.error("Could not read account details:", storageError);
  }

  const emailMatches = account?.email && account.email.trim().toLowerCase() === email;
  const passwordMatches = account?.password && account.password === password;
  if (!emailMatches || !passwordMatches) {
    error.textContent = "Incorrect email or password. Please try again.";
    error.classList.remove("hidden");
    form.querySelector('input[type="password"]').select();
    return;
  }

  error.classList.add("hidden");
  showRoute("admin");
});

document.querySelector("#signup-form").addEventListener("submit", (event) => {
  event.preventDefault();
  const form = event.currentTarget;
  const name = form.querySelector('input[type="text"]').value.trim();
  const email = form.querySelector('input[type="email"]').value.trim();
  const password = form.querySelector('input[type="password"]').value;
  if (!name || !email || password.length < 6) return;
  try {
    localStorage.setItem("pitlane-account", JSON.stringify({ name, email, password }));
  } catch (error) {
    console.error("Could not save account details:", error);
  }
  showRoute("admin");
});
const today = new Date();
document.querySelector("#today-label").textContent = new Intl.DateTimeFormat("en-IN", { weekday: "long", month: "long", day: "numeric", year: "numeric" }).format(today).toUpperCase();
document.querySelector("#schedule-date").textContent = new Intl.DateTimeFormat("en-IN", { weekday: "long", month: "short", day: "numeric" }).format(today);
render();
