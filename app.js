const STORAGE_KEY = "roomsync-demo-v1";

const holidayThemes = {
  christmas: { label: "Christmas", background: "#35a45b", accent: "#e96972" },
  halloween: { label: "Halloween", background: "#81509e", accent: "#ffa04a" },
  stpatricks: { label: "St. Patrick's Day", background: "#f4faf2", accent: "#3b995c" },
  easter: { label: "Easter", background: "#a07bb8", accent: "#f6e16e" },
  eid: { label: "Eid", background: "#d3d3d3", accent: "#d4b35a" },
};

const communityHolidayColors = {
  christmas: { label: "Christmas", primary: "#35a45b", secondary: "#e96972" },
  halloween: { label: "Halloween", primary: "#81509e", secondary: "#ffa04a" },
  stpatricks: { label: "St. Patrick's Day", primary: "#eaf8e8", secondary: "#3a8556" },
  easter: { label: "Easter", primary: "#a07bb8", secondary: "#f6e16e" },
  eid: { label: "Eid", primary: "#d4b35a", secondary: "#d3d3d3" },
};

function createIslamicCalendarFormatter() {
  const options = { month: "numeric", day: "numeric" };
  const umalqura = new Intl.DateTimeFormat("en-u-ca-islamic-umalqura-nu-latn", options);
  if (umalqura.resolvedOptions().calendar === "islamic-umalqura") return umalqura;
  const islamic = new Intl.DateTimeFormat("en-u-ca-islamic-nu-latn", options);
  return islamic.resolvedOptions().calendar.startsWith("islamic") ? islamic : null;
}

const islamicCalendarFormatter = createIslamicCalendarFormatter();

const people = [
  {
    id: "maya",
    name: "Maya Chen",
    initials: "MC",
    location: "Inner East, Portland",
    match: 96,
    color: "avatar-green",
    bio: "Looking for a thoughtful roommate to share a sunny place and make everyday life a little easier.",
    interests: ["Shared rent", "Meal prep", "Gardening"],
    intro: "Hey Jamie! I saw we both value keeping things calm and sharing the everyday stuff. What kind of place are you looking for?",
  },
  {
    id: "alex",
    name: "Alex Rivera",
    initials: "AR",
    location: "Sellwood, Portland",
    match: 91,
    color: "avatar-peach",
    bio: "Friendly, tidy homebody hoping to split errands, meal prep, and the cost of a new place.",
    interests: ["Errands", "Meal prep", "Budgeting"],
    intro: "Hi Jamie! Your profile sounds like a good fit. I'd love to compare notes on what sharing a home could look like.",
  },
  {
    id: "sam",
    name: "Sam Patel",
    initials: "SP",
    location: "Northeast, Portland",
    match: 87,
    color: "avatar-lilac",
    bio: "Seeking a reliable housemate who believes a shared checklist can save a lot of conversations.",
    interests: ["Chores", "Quiet home", "Gardening"],
    intro: "Hello Jamie! I'm a big fan of making chores feel fair. What are the most important things in a shared home for you?",
  },
];

function createDemoPeople(count) {
  const firstNames = [
    "Avery", "Jordan", "Riley", "Casey", "Morgan", "Taylor", "Quinn", "Cameron",
    "Skylar", "Rowan", "Reese", "Finley", "Parker", "Emerson", "Hayden", "Sage",
    "Kendall", "Dakota", "Ellis", "Blair",
  ];
  const lastNames = [
    "Brooks", "Kim", "Foster", "Nguyen", "Bennett", "Wallace", "Murphy", "Garcia",
    "Cooper", "Bailey", "Reed", "Howard", "Price", "Torres", "Bell", "Ross",
    "Turner", "James", "Lane", "Jenkins",
  ];
  const locations = [
    "Alberta Arts, Portland", "Hawthorne, Portland", "Pearl District, Portland",
    "St. Johns, Portland", "Sellwood, Portland", "Montavilla, Portland",
    "Woodstock, Portland", "Boise-Eliot, Portland",
  ];
  const colors = ["avatar-green", "avatar-peach", "avatar-lilac"];
  const interestOptions = ["Shared rent", "Chores", "Errands", "Meal prep", "Quiet home", "Gardening", "Budgeting"];
  const bios = [
    "Hoping to find a considerate roommate for a cozy, well-kept home.",
    "Looking to share errands and make everyday routines a little easier.",
    "A friendly homebody who enjoys cooking and keeping common spaces tidy.",
    "Searching for a housemate who values clear communication and a calm home.",
    "Excited to split chores fairly and build a welcoming shared space.",
    "Looking for a reliable roommate to share costs, plans, and the occasional meal.",
  ];
  const introductions = [
    "Hi Jamie! I'm hoping to find a friendly housemate and make sharing a home feel easy.",
    "Hello Jamie! I'd love to compare notes about chores, routines, and what makes a place feel like home.",
    "Hey Jamie! I'm looking for a thoughtful roommate who enjoys a comfortable, respectful home.",
    "Hi Jamie! Your profile caught my eye. What are you hoping to find in a housemate?",
  ];

  return Array.from({ length: count }, (_, index) => {
    const firstName = firstNames[index % firstNames.length];
    const lastName = lastNames[Math.floor(index / firstNames.length) % lastNames.length];
    const name = `${firstName} ${lastName}`;
    const interestOffset = index % interestOptions.length;
    return {
      id: `demo-person-${String(index + 1).padStart(3, "0")}`,
      name,
      initials: `${firstName[0]}${lastName[0]}`,
      location: locations[index % locations.length],
      match: 82 + (index * 7) % 18,
      color: colors[index % colors.length],
      bio: bios[index % bios.length],
      interests: [0, 2, 4].map((offset) => interestOptions[(interestOffset + offset) % interestOptions.length]),
      intro: introductions[index % introductions.length],
    };
  });
}

people.push(...createDemoPeople(97));

const starterTasks = [
  { text: "Pick up the pantry order", done: false },
  { text: "Take recycling out", done: true },
  { text: "Water the windowsill herbs", done: false },
];

const defaultState = {
  displayName: "Jamie Davis",
  connections: [],
  connectionRequests: [],
  blockedConnections: [],
  chats: {},
  tasks: { household: [{ text: "Plan this week's meals", done: false }, { text: "Restock laundry detergent", done: true }] },
  communityPosts: [],
  region: "Portland, Oregon",
  regionManuallySelected: false,
  preferences: ["Shared rent", "Chores", "Errands"],
  homeColor: "#ffffff",
  holidayTheme: null,
  addressShares: {},
};

function readState() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (saved && typeof saved === "object") {
      return {
        ...defaultState,
        ...saved,
        displayName: typeof saved.displayName === "string" && saved.displayName.trim()
          ? saved.displayName.trim().slice(0, 40)
          : defaultState.displayName,
        connections: Array.isArray(saved.connections) ? saved.connections : [],
        connectionRequests: Array.isArray(saved.connectionRequests)
          ? saved.connectionRequests.filter((personId) => typeof personId === "string" && people.some((person) => person.id === personId))
          : [],
        blockedConnections: Array.isArray(saved.blockedConnections)
          ? saved.blockedConnections.filter((personId) => typeof personId === "string" && people.some((person) => person.id === personId))
          : [],
        region: typeof saved.region === "string" ? saved.region : defaultState.region,
        regionManuallySelected: typeof saved.regionManuallySelected === "boolean"
          ? saved.regionManuallySelected
          : typeof saved.region === "string" && saved.region !== defaultState.region,
        chats: saved.chats && typeof saved.chats === "object" ? saved.chats : {},
        tasks: saved.tasks && typeof saved.tasks === "object" ? saved.tasks : defaultState.tasks,
        communityPosts: Array.isArray(saved.communityPosts)
          ? saved.communityPosts
            .filter((post) => post && typeof post === "object" && !Array.isArray(post) && typeof post.text === "string")
            .map((post, index) => ({
              ...post,
              id: typeof post.id === "string" && post.id ? post.id : `legacy-community-${index}`,
              replyToId: typeof post.replyToId === "string" ? post.replyToId : null,
              replyToName: typeof post.replyToName === "string" ? post.replyToName : null,
            }))
          : [],
        preferences: Array.isArray(saved.preferences) ? saved.preferences : defaultState.preferences,
        homeColor: /^#[0-9a-f]{6}$/i.test(saved.homeColor) ? saved.homeColor : defaultState.homeColor,
        holidayTheme: Object.hasOwn(holidayThemes, saved.holidayTheme) ? saved.holidayTheme : null,
        addressShares: saved.addressShares && typeof saved.addressShares === "object" ? saved.addressShares : {},
      };
    }
  } catch (error) {
    console.warn("RoomSync could not load saved demo data.", error);
  }
  return structuredClone(defaultState);
}

let state = readState();
let activeChatId = null;
let toastTimeout;
let addressDialogPersonId = null;
let locationSharePersonId = null;
let activeCommunityReply = null;
let profileDialogPersonId = null;

const $ = (selector, root = document) => root.querySelector(selector);
const escapeHtml = (value) => String(value).replace(/[&<>"']/g, (char) => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
})[char]);

function profileInitials(name) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  return parts.length > 1
    ? `${parts[0][0]}${parts.at(-1)[0]}`.toUpperCase()
    : (parts[0] || "U").slice(0, 2).toUpperCase();
}

function newCommunityPostId() {
  return `community-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`;
}

function personalizedIntro(person) {
  const firstName = state.displayName.trim().split(/\s+/)[0];
  return person.intro.replaceAll("Jamie", firstName);
}

function saveState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (error) {
    console.warn("RoomSync could not save demo data.", error);
    showToast("Changes could not be saved in this browser.");
  }
}

function showToast(message) {
  const toast = $("#toast");
  toast.textContent = message;
  toast.classList.add("visible");
  clearTimeout(toastTimeout);
  toastTimeout = setTimeout(() => toast.classList.remove("visible"), 2800);
}

function personFor(id) {
  return people.find((person) => person.id === id);
}

function connectedPeople() {
  return state.connections.map(personFor).filter(Boolean);
}

function rankedMatches() {
  return people.map((person) => {
    const overlap = person.interests.filter((interest) => state.preferences.includes(interest)).length;
    const score = Math.min(99, 68 + overlap * 7 + Math.round((person.match - 85) / 5));
    return { person, score };
  }).sort((a, b) => b.score - a.score);
}

function randomAvailablePerson() {
  const availablePeople = people.filter((person) =>
    !state.connections.includes(person.id) && !state.connectionRequests.includes(person.id));
  if (!availablePeople.length) return null;
  return availablePeople[Math.floor(Math.random() * availablePeople.length)];
}

function renderConnections() {
  const connections = connectedPeople();
  $("#connection-list").innerHTML = connections.length
    ? connections.map((person) => `
      <button class="connection-row" data-chat="${person.id}">
        <span class="mini-avatar ${person.color}">${person.initials}</span>
        <span class="connection-copy"><strong>${escapeHtml(person.name)}</strong><small>Connected</small></span>
      </button>`).join("")
    : '<div class="empty-connections">Your next good connection could be right around the corner.</div>';
  $("#message-count").textContent = String(connections.length);
  $("#conversation-total").textContent = `${connections.length} ${connections.length === 1 ? "connection" : "connections"}`;
}

function renderMatches() {
  $("#match-list").innerHTML = rankedMatches().map(({ person, score }) => {
    const connected = state.connections.includes(person.id);
    const requestPending = state.connectionRequests.includes(person.id);
    return `
      <article class="match-card">
        <div class="match-card-top">
          <button type="button" class="match-profile-button" data-profile-id="${person.id}" aria-label="View ${escapeHtml(person.name)}'s profile">
            <span class="person-avatar ${person.color}">${person.initials}</span>
            <span class="person-details"><strong>${escapeHtml(person.name)}</strong><small>${escapeHtml(person.location)}</small></span>
          </button>
          <span class="match-score">${score}% fit</span>
        </div>
        <p>${escapeHtml(person.bio)}</p>
        <div class="interest-list">${person.interests.map((interest) => `<span class="interest">${escapeHtml(interest)}</span>`).join("")}</div>
        <button type="button" class="connect-button ${connected || requestPending ? "connected" : ""}" ${connected ? `data-connect="${person.id}"` : requestPending ? "disabled" : `data-request-connect="${person.id}"`}>
          ${connected ? "Open your chat  →" : requestPending ? "Request sent" : "Send connection request  →"}
        </button>
      </article>`;
  }).join("");
}

function renderMessages() {
  renderConnections();
  const connections = connectedPeople();
  $("#conversation-list").innerHTML = connections.length
    ? connections.map((person) => {
      const isBlocked = state.blockedConnections.includes(person.id);
      const messages = state.chats[person.id] || [];
      const lastMessage = isBlocked
        ? [...messages].reverse().find((message) => message.mine)?.text || "Messages hidden while blocked"
        : messages.at(-1)?.text || personalizedIntro(person);
      return `<button class="conversation-row ${activeChatId === person.id ? "selected" : ""}" data-chat="${person.id}">
        <span class="chat-avatar ${person.color}">${person.initials}</span>
        <span class="conversation-copy"><strong>${escapeHtml(person.name)}</strong><small>${escapeHtml(lastMessage)}</small></span>
        <span class="conversation-time">now</span>
      </button>`;
    }).join("")
    : '<div class="empty-conversation">No conversations yet. Say hello to someone you would like to connect with.</div>';

  if (!activeChatId || !state.connections.includes(activeChatId)) {
    activeChatId = connections[0]?.id || null;
  }
  renderChat();
}

function renderChat() {
  const person = personFor(activeChatId);
  const chatPanel = $("#chat-panel");
  if (!person || !state.connections.includes(person.id)) {
    chatPanel.innerHTML = `<div class="chat-empty"><span class="empty-illustration">⌁</span><strong>Your next conversation starts here.</strong><p>Connect with someone to chat and keep track of shared tasks in one place.</p></div>`;
    return;
  }

  const connections = connectedPeople();
  const currentIndex = connections.findIndex((connection) => connection.id === person.id);
  const nextPerson = connections.length > 1 ? connections[(currentIndex + 1) % connections.length] : null;
  const isBlocked = state.blockedConnections.includes(person.id);
  const tasks = state.tasks[person.id] || starterTasks;
  state.tasks[person.id] = tasks;
  const allMessages = state.chats[person.id] || [{ text: personalizedIntro(person), mine: false, time: "just now" }];
  const messages = isBlocked ? allMessages.filter((message) => message.mine || message.system) : allMessages;
  const sharedAddress = state.addressShares[person.id];
  chatPanel.innerHTML = `
    <div class="chat-header">
      <span class="chat-avatar ${person.color}">${person.initials}</span>
      <div class="chat-header-copy"><strong>${escapeHtml(person.name)}</strong><small>${escapeHtml(person.location)} · Connected just now</small></div>
      <div class="chat-header-actions">
        ${nextPerson ? `<button type="button" class="address-button" data-next-chat="${nextPerson.id}" aria-label="Switch to ${escapeHtml(nextPerson.name)}">Switch chat →</button>` : ""}
        <button type="button" class="address-button" data-address-person="${person.id}">${sharedAddress ? "View / update address" : "Add your address"}</button>
        <button type="button" class="address-button location-share-button" data-location-person="${person.id}">Share location</button>
        <button type="button" class="address-button block-connection-button ${isBlocked ? "unblock-connection-button" : ""}" data-toggle-block="${person.id}" aria-pressed="${isBlocked}">${isBlocked ? "Unblock connection" : "Block connection"}</button>
        <button type="button" class="address-button delete-connection-button" data-delete-connection="${person.id}">Delete connection</button>
      </div>
    </div>
    <div class="chat-body">
      <div class="chat-messages"><div class="chat-date">YOUR CONVERSATION</div>
        ${isBlocked ? `<div class="blocked-chat-notice" role="status">Messages from ${escapeHtml(person.name)} are hidden while blocked. Unblock to show them again.</div>` : ""}
        ${sharedAddress ? `<div class="shared-address-card"><strong>Address shared with ${escapeHtml(person.name)}</strong><span>${escapeHtml(sharedAddress)}</span></div>` : ""}
        ${messages.map((message) => message.system
          ? `<div class="chat-activity">${escapeHtml(message.text)}<time>${escapeHtml(message.time || "just now")}</time></div>`
          : `<div class="chat-bubble ${message.mine ? "mine" : ""}">${escapeHtml(message.text)}<time>${escapeHtml(message.time || "just now")}</time></div>`).join("")}
      </div>
      <form class="chat-composer" id="chat-form"><label class="sr-only" for="chat-input">Write a message</label><input id="chat-input" maxlength="500" placeholder="Write a message…" required /><button type="submit" aria-label="Send message">↑</button></form>
    </div>
    <div class="checklist">
      <div class="checklist-heading"><strong>Shared checklist</strong><span>${tasks.filter((task) => task.done).length} of ${tasks.length} done</span></div>
      <div class="checklist-items">${tasks.map((task, index) => `<label class="task-row ${task.done ? "done" : ""}"><input type="checkbox" data-task="${index}" ${task.done ? "checked" : ""} /><span>${escapeHtml(task.text)}</span></label>`).join("")}</div>
      <p class="checklist-note">Checklist activity appears in this chat on this device; this demo doesn't send it to another person.</p>
      <form class="task-add-form" id="shared-task-form"><label class="sr-only" for="shared-task-input">Add a shared task</label><input id="shared-task-input" maxlength="100" placeholder="Add a task you can share…" required /><button type="submit">＋ Add</button></form>
    </div>`;
  const messageList = $(".chat-messages", chatPanel);
  messageList.scrollTop = messageList.scrollHeight;
}

function addChecklistActivity(personId, text) {
  state.chats[personId] = [
    ...(state.chats[personId] || []),
    { text, system: true, time: "just now" },
  ];
}

function isChecklistComplete(tasks) {
  return tasks.length > 0 && tasks.every((task) => task.done);
}

function renderPersonProfile(personId) {
  const person = personFor(personId);
  if (!person) return;
  profileDialogPersonId = personId;
  const connected = state.connections.includes(personId);
  const requestPending = state.connectionRequests.includes(personId);
  $("#person-profile-name").textContent = person.name;
  $("#person-profile-location").textContent = person.location;
  $("#person-profile-avatar").className = `person-avatar ${person.color}`;
  $("#person-profile-avatar").textContent = person.initials;
  $("#person-profile-bio").textContent = person.bio;
  $("#person-profile-interests").innerHTML = person.interests
    .map((interest) => `<span class="interest">${escapeHtml(interest)}</span>`)
    .join("");
  $("#person-profile-status").textContent = connected
    ? "You’re connected."
    : requestPending
      ? "Your request is pending. This demo can’t deliver it or receive a response."
      : "Send a request to start a conversation.";
  $("#send-profile-request").hidden = connected || requestPending;
  $("#open-profile-chat").hidden = !connected;
  const dialog = $("#person-profile-dialog");
  if (!dialog.open) dialog.showModal();
}

function requestConnection(personId) {
  const person = personFor(personId);
  if (!person || state.connections.includes(personId) || state.connectionRequests.includes(personId)) return;
  state.connectionRequests.push(personId);
  saveState();
  renderMatches();
  if ($("#person-profile-dialog").open && profileDialogPersonId === personId) renderPersonProfile(personId);
  showToast(`Connection request for ${person.name} saved on this device.`);
}

function deleteConnection(personId) {
  const person = personFor(personId);
  if (!person || !state.connections.includes(personId)) return;
  const confirmed = window.confirm(
    `Remove ${person.name} as a connection? Their chat, shared checklist, and saved address will be deleted from this device.`,
  );
  if (!confirmed) return;
  state.connections = state.connections.filter((connectionId) => connectionId !== personId);
  state.connectionRequests = state.connectionRequests.filter((requestId) => requestId !== personId);
  state.blockedConnections = state.blockedConnections.filter((blockedId) => blockedId !== personId);
  delete state.chats[personId];
  delete state.tasks[personId];
  delete state.addressShares[personId];
  if (activeChatId === personId) activeChatId = null;
  saveState();
  renderMessages();
  renderMatches();
  showToast(`${person.name} was removed from your connections.`);
}

function toggleConnectionBlock(personId) {
  const person = personFor(personId);
  if (!person || !state.connections.includes(personId)) return;
  const isBlocked = state.blockedConnections.includes(personId);
  state.blockedConnections = isBlocked
    ? state.blockedConnections.filter((blockedId) => blockedId !== personId)
    : [...state.blockedConnections, personId];
  saveState();
  renderMessages();
  showToast(isBlocked
    ? `Messages from ${person.name} are visible again.`
    : `Messages from ${person.name} are now hidden.`);
}

function connectTo(personId) {
  const person = personFor(personId);
  if (!person) return;
  const isNewConnection = !state.connections.includes(personId);
  if (isNewConnection) {
    state.connectionRequests = state.connectionRequests.filter((requestId) => requestId !== personId);
    state.connections.push(personId);
    state.chats[personId] = [{ text: personalizedIntro(person), mine: false, time: "just now" }];
    state.tasks[personId] = structuredClone(starterTasks);
    saveState();
    renderConnections();
    renderMatches();
    showToast(`You're connected with ${person.name}. Your chat and checklist are ready.`);
  }
  activeChatId = personId;
  navigate("messages");
  if (isNewConnection) openAddressDialog(personId);
}

function navigate(view) {
  const panel = $(`#view-${view}`);
  if (!panel) return;
  document.querySelectorAll(".view-panel").forEach((item) => item.classList.toggle("active", item === panel));
  document.querySelectorAll(".nav-link").forEach((item) => item.classList.toggle("active", item.dataset.view === view));
  document.body.classList.add("custom-background-active");
  document.body.classList.toggle("home-view-active", view === "home");
  const titles = { discover: "Discover people", messages: "Messages", minigames: "Mini games", community: "Community", home: "My household" };
  $("#page-title").textContent = titles[view];
  if (view === "messages") renderMessages();
  if (view === "home") renderHousehold();
  window.dispatchEvent(new CustomEvent("roomsync:viewchange", { detail: view }));
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function renderCommunity() {
  updateCommunityHolidayTheme();
  const starterPosts = [
    { id: "starter-maya", profileId: "maya", name: "Maya Chen", initials: "MC", color: "avatar-green", time: "12 min ago", text: "Anyone have tips for finding a roommate who is also happy to split grocery runs? My last place turned every trip into a solo mission." },
    { id: "starter-alex", profileId: "alex", name: "Alex Rivera", initials: "AR", color: "avatar-peach", time: "38 min ago", text: "We started a shared Sunday reset: 30 minutes for the kitchen, then we cook together. Somehow chores feel much less like chores now." },
    { id: "starter-sam", profileId: "sam", name: "Sam Patel", initials: "SP", color: "avatar-lilac", time: "1 hr ago", text: "A reminder that it is okay to be upfront about your budget when you are looking for a place. The right people will appreciate the honesty." },
  ];
  const posts = [
    ...state.communityPosts.map((post) => ({ ...post, name: state.displayName, initials: profileInitials(state.displayName), color: "avatar-green", time: "just now", mine: true })),
    ...starterPosts,
  ];
  $("#feed-messages").innerHTML = posts.map((post) => `
    <article class="feed-post">
      ${post.profileId
        ? `<button type="button" class="message-avatar community-profile-trigger ${post.color}" data-profile-id="${escapeHtml(post.profileId)}" aria-label="View ${escapeHtml(post.name)}'s profile">${escapeHtml(post.initials)}</button>`
        : `<span class="message-avatar ${post.color}">${escapeHtml(post.initials)}</span>`}
      <div class="feed-post-content">
        <div class="feed-post-meta">${post.profileId
          ? `<button type="button" class="community-profile-name" data-profile-id="${escapeHtml(post.profileId)}" aria-label="View ${escapeHtml(post.name)}'s profile">${escapeHtml(post.name)}</button>`
          : `<strong>${escapeHtml(post.name)}</strong>`}<span>· ${escapeHtml(post.time)}</span></div>
        ${post.replyToName ? `<small class="community-post-replying">Replying to ${escapeHtml(post.replyToName)}</small>` : ""}
        <p>${escapeHtml(post.text)}</p>
        <div class="community-post-actions">
          <button type="button" class="community-post-action" data-reply-id="${escapeHtml(post.id)}" data-reply-name="${escapeHtml(post.name)}" aria-label="Reply to ${escapeHtml(post.name)}">Reply</button>
          ${post.mine ? `<button type="button" class="community-post-action" data-copy-post="${escapeHtml(post.id)}" aria-label="Copy your message">Copy</button><button type="button" class="community-post-action delete-community-post" data-delete-post="${escapeHtml(post.id)}" aria-label="Delete your message">Delete</button>` : ""}
        </div>
      </div>
    </article>`).join("");
  $("#feed-region").textContent = state.region;
  $("#region-select").value = state.region;
}

function getDeviceCountryName() {
  const locales = navigator.languages?.length ? navigator.languages : [navigator.language].filter(Boolean);
  const displayName = new Intl.DisplayNames(["en"], { type: "region" });
  for (const locale of locales) {
    const region = new Intl.Locale(locale).region;
    if (!region || !/^[A-Z]{2}$/.test(region)) continue;
    const countryName = displayName.of(region);
    if (countryName && countryName !== region) return countryName;
  }
  return null;
}

function applyDeviceRegion() {
  if (state.regionManuallySelected) return;
  const countryName = getDeviceCountryName();
  if (!countryName) return;
  const regionSelect = $("#region-select");
  if (![...regionSelect.options].some((option) => option.value === countryName)) {
    const option = document.createElement("option");
    option.value = countryName;
    option.textContent = countryName;
    regionSelect.insertBefore(option, regionSelect.querySelector('option[value="Everywhere"]'));
  }
  state.region = countryName;
  saveState();
}

function easterSunday(year) {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31);
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(year, month - 1, day);
}

function automaticHolidayFor(date) {
  const month = date.getMonth() + 1;
  const day = date.getDate();
  const fixedHoliday = {
    "3-17": "stpatricks",
    "10-31": "halloween",
    "12-25": "christmas",
  }[`${month}-${day}`];
  if (fixedHoliday) return fixedHoliday;

  const easter = easterSunday(date.getFullYear());
  if (month === easter.getMonth() + 1 && day === easter.getDate()) return "easter";

  if (islamicCalendarFormatter) {
    const parts = islamicCalendarFormatter.formatToParts(date);
    const islamicMonth = Number(parts.find((part) => part.type === "month")?.value);
    const islamicDay = Number(parts.find((part) => part.type === "day")?.value);
    if ((islamicMonth === 10 && islamicDay === 1) || (islamicMonth === 12 && islamicDay === 10)) {
      return "eid";
    }
  }
  return null;
}

function updateCommunityHolidayTheme() {
  const communityPanel = $("#view-community");
  const notice = $("#community-holiday-note");
  const themeName = automaticHolidayFor(new Date());
  const theme = communityHolidayColors[themeName];
  if (!theme) {
    communityPanel.removeAttribute("data-auto-holiday-theme");
    communityPanel.style.removeProperty("--community-holiday-primary");
    communityPanel.style.removeProperty("--community-holiday-secondary");
    notice.hidden = true;
    notice.textContent = "";
    return;
  }
  communityPanel.dataset.autoHolidayTheme = themeName;
  communityPanel.style.setProperty("--community-holiday-primary", theme.primary);
  communityPanel.style.setProperty("--community-holiday-secondary", theme.secondary);
  notice.textContent = themeName === "eid"
    ? "Eid colors are active today using an approximate lunar calendar date. Your existing colors will return tomorrow."
    : `${theme.label} colors are active today. Your existing colors will return tomorrow.`;
  notice.hidden = false;
}

function scheduleCommunityHolidayRefresh() {
  const now = new Date();
  const nextMidnight = new Date(now);
  nextMidnight.setHours(24, 0, 0, 0);
  setTimeout(() => {
    updateCommunityHolidayTheme();
    scheduleCommunityHolidayRefresh();
  }, nextMidnight.getTime() - now.getTime() + 50);
}

function renderHousehold() {
  const tasks = state.tasks.household || [];
  $("#household-tasks").innerHTML = tasks.length
    ? tasks.map((task, index) => `<label class="household-task ${task.done ? "done" : ""}"><input type="checkbox" data-household-task="${index}" ${task.done ? "checked" : ""} /><span>${escapeHtml(task.text)}</span><small>${task.done ? "Done" : "To do"}</small></label>`).join("")
    : '<p class="empty-conversation">Nothing on your list yet. Add a task to get started.</p>';
}

function renderProfile() {
  const initials = profileInitials(state.displayName);
  $("#profile-name-display").textContent = state.displayName;
  $("#profile-avatar").textContent = initials;
  $("#top-profile-button").textContent = initials;
  $("#top-profile-button").setAttribute("aria-label", `Edit profile for ${state.displayName}`);
}

function applyHomeColor() {
  const holidayTheme = holidayThemes[state.holidayTheme];
  const color = holidayTheme?.background || state.homeColor;
  document.body.classList.toggle("halloween-theme-active", state.holidayTheme === "halloween");
  document.body.classList.toggle("christmas-theme-active", state.holidayTheme === "christmas");
  document.body.classList.toggle("stpatricks-theme-active", state.holidayTheme === "stpatricks");
  document.body.classList.toggle("easter-theme-active", state.holidayTheme === "easter");
  document.body.classList.toggle("eid-theme-active", state.holidayTheme === "eid");
  let snowLayer = document.querySelector(".christmas-snow-layer");
  if (state.holidayTheme === "christmas") {
    if (!snowLayer) {
      snowLayer = document.createElement("div");
      snowLayer.className = "christmas-snow-layer";
      snowLayer.setAttribute("aria-hidden", "true");
      const snowflakes = [
        [4, 12, 14, 14, -24], [10, 52, 18, 11, 18], [17, 26, 16, 16, -16],
        [23, 68, 20, 10, 22], [29, 8, 15, 13, -20], [35, 44, 19, 17, 16],
        [41, 79, 17, 12, -14], [47, 31, 14, 15, 20], [53, 61, 21, 10, -18],
        [59, 17, 18, 16, 14], [65, 73, 15, 12, -22], [71, 38, 20, 14, 19],
        [77, 4, 17, 11, -16], [83, 55, 16, 17, 21], [89, 23, 19, 13, -19],
        [96, 83, 14, 15, 17],
      ];
      snowflakes.forEach(([left, top, duration, size, drift]) => {
        const flake = document.createElement("span");
        flake.className = "christmas-snowflake";
        flake.textContent = "❄";
        flake.style.setProperty("--snow-left", `${left}%`);
        flake.style.setProperty("--snow-top", `${top}%`);
        flake.style.setProperty("--snow-duration", `${duration}s`);
        flake.style.setProperty("--snow-size", `${size}px`);
        flake.style.setProperty("--snow-drift", `${drift}px`);
        flake.style.setProperty("--snow-delay", `-${(top / 100) * duration}s`);
        snowLayer.append(flake);
      });
      document.querySelector(".main-content")?.append(snowLayer);
    }
  } else {
    snowLayer?.remove();
  }
  let pumpkinLayer = document.querySelector(".halloween-pumpkin-layer");
  if (state.holidayTheme === "halloween") {
    if (!pumpkinLayer) {
      pumpkinLayer = document.createElement("div");
      pumpkinLayer.className = "halloween-pumpkin-layer";
      pumpkinLayer.setAttribute("aria-hidden", "true");
      const pumpkinPositions = [
        [8, 12, 15, 13], [24, 38, 19, 17], [41, 8, 13, 22],
        [57, 31, 17, 15], [72, 6, 14, 19], [88, 42, 18, 16],
        [16, 68, 13, 21], [34, 78, 18, 14], [63, 72, 14, 20], [82, 82, 16, 18],
      ];
      pumpkinPositions.forEach(([left, delay, duration, size]) => {
        const pumpkin = document.createElement("span");
        pumpkin.textContent = "🎃";
        pumpkin.style.setProperty("--pumpkin-left", `${left}%`);
        pumpkin.style.setProperty("--pumpkin-delay", `-${delay}s`);
        pumpkin.style.setProperty("--pumpkin-duration", `${duration}s`);
        pumpkin.style.setProperty("--pumpkin-size", `${size}px`);
        pumpkinLayer.append(pumpkin);
      });
      document.querySelector(".main-content")?.append(pumpkinLayer);
    }
  } else {
    pumpkinLayer?.remove();
  }
  let cloverLayer = document.querySelector(".stpatricks-clover-layer");
  if (state.holidayTheme === "stpatricks") {
    if (!cloverLayer) {
      cloverLayer = document.createElement("div");
      cloverLayer.className = "stpatricks-clover-layer";
      cloverLayer.setAttribute("aria-hidden", "true");
      const cloverPositions = [
        [7, 9, 15, 18], [14, 56, 20, 14], [21, 28, 17, 21],
        [28, 74, 19, 16], [35, 14, 16, 13], [42, 48, 21, 19],
        [49, 82, 18, 15], [56, 34, 15, 22], [63, 63, 20, 14],
        [70, 5, 17, 18], [77, 43, 22, 16], [84, 70, 16, 20],
        [91, 22, 19, 14], [96, 59, 15, 18],
      ];
      cloverPositions.forEach(([left, top, duration, size]) => {
        const clover = document.createElement("span");
        clover.textContent = "🍀";
        clover.style.setProperty("--clover-left", `${left}%`);
        clover.style.setProperty("--clover-top", `${top}%`);
        clover.style.setProperty("--clover-duration", `${duration}s`);
        clover.style.setProperty("--clover-size", `${size}px`);
        clover.style.setProperty("--clover-delay", `-${(top / 100) * duration}s`);
        cloverLayer.append(clover);
      });
      document.querySelector(".main-content")?.append(cloverLayer);
    }
  } else {
    cloverLayer?.remove();
  }
  let easterEggLayer = document.querySelector(".easter-egg-layer");
  if (state.holidayTheme === "easter") {
    if (!easterEggLayer) {
      easterEggLayer = document.createElement("div");
      easterEggLayer.className = "easter-egg-layer";
      easterEggLayer.setAttribute("aria-hidden", "true");
      const eggPositions = [
        [7, 12, 16, 13, 19, 8], [14, 58, 20, 15, 22, 42],
        [22, 31, 18, 12, 18, 190], [30, 78, 21, 14, 21, 320],
        [38, 17, 15, 16, 24, 50], [46, 48, 19, 13, 20, 270],
        [54, 84, 17, 15, 23, 140], [62, 37, 22, 12, 18, 350],
        [70, 67, 16, 14, 21, 215], [78, 8, 20, 16, 24, 25],
        [86, 45, 18, 13, 19, 115], [94, 73, 21, 15, 22, 300],
      ];
      eggPositions.forEach(([left, top, duration, width, height, hue]) => {
        const egg = document.createElement("span");
        egg.className = "easter-egg";
        egg.style.setProperty("--egg-left", `${left}%`);
        egg.style.setProperty("--egg-top", `${top}%`);
        egg.style.setProperty("--egg-duration", `${duration}s`);
        egg.style.setProperty("--egg-width", `${width}px`);
        egg.style.setProperty("--egg-height", `${height}px`);
        egg.style.setProperty("--egg-hue", hue);
        egg.style.setProperty("--egg-delay", `-${(top / 100) * duration}s`);
        easterEggLayer.append(egg);
      });
      document.querySelector(".main-content")?.append(easterEggLayer);
    }
  } else {
    easterEggLayer?.remove();
  }
  let eidSkyLayer = document.querySelector(".eid-sky-layer");
  if (state.holidayTheme === "eid") {
    if (!eidSkyLayer) {
      eidSkyLayer = document.createElement("div");
      eidSkyLayer.className = "eid-sky-layer";
      eidSkyLayer.setAttribute("aria-hidden", "true");
      const celestialBodies = [
        ["star", "✦", 7, 11, 13, 2.6], ["star", "✧", 14, 43, 10, 3.2],
        ["star", "✦", 22, 76, 15, 2.4], ["star", "✧", 30, 22, 11, 3.5],
        ["star", "✦", 38, 58, 12, 2.8], ["star", "✧", 47, 8, 14, 3.1],
        ["star", "✦", 55, 84, 11, 2.5], ["star", "✧", 63, 35, 15, 3.4],
        ["star", "✦", 72, 67, 10, 2.7], ["star", "✧", 81, 16, 13, 3.3],
        ["star", "✦", 89, 49, 12, 2.4], ["star", "✧", 96, 78, 14, 3.1],
        ["moon", "☾", 18, 19, 30, 18], ["moon", "☾", 74, 54, 25, 21],
        ["moon", "☾", 43, 91, 22, 20],
      ];
      celestialBodies.forEach(([type, symbol, left, top, size, duration], index) => {
        const body = document.createElement("span");
        body.className = `eid-${type}`;
        body.textContent = symbol;
        body.style.setProperty("--sky-left", `${left}%`);
        body.style.setProperty("--sky-top", `${top}%`);
        body.style.setProperty("--sky-size", `${size}px`);
        body.style.setProperty("--sky-duration", `${duration}s`);
        body.style.setProperty("--sky-delay", `-${(index * 0.7) % duration}s`);
        eidSkyLayer.append(body);
      });
      document.querySelector(".main-content")?.append(eidSkyLayer);
    }
  } else {
    eidSkyLayer?.remove();
  }
  const channels = color.slice(1).match(/.{2}/g).map((channel) => Number.parseInt(channel, 16) / 255);
  const luminance = channels
    .map((channel) => channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4)
    .reduce((sum, channel, index) => sum + channel * [0.2126, 0.7152, 0.0722][index], 0);
  document.documentElement.style.setProperty("--home-background", color);
  document.documentElement.style.setProperty("--home-accent", holidayTheme?.accent || "#2563eb");
  document.documentElement.style.setProperty("--home-foreground", luminance > 0.179 ? "#111" : "#fff");
  $("#home-color-input").value = color;
  document.querySelectorAll("[data-holiday-theme]").forEach((button) => {
    button.setAttribute("aria-pressed", String(button.dataset.holidayTheme === state.holidayTheme));
  });
  $("#reset-holiday-colors").disabled = !state.holidayTheme;
}

$("#change-home-color").addEventListener("click", () => $("#home-color-input").click());
$("#home-color-input").addEventListener("input", (event) => {
  state.homeColor = event.currentTarget.value;
  state.holidayTheme = null;
  applyHomeColor();
  saveState();
});
$("#holiday-colors-button").addEventListener("click", () => $("#holiday-colors-dialog").showModal());
$("#holiday-colors-dialog").addEventListener("click", (event) => {
  const button = event.target.closest("[data-holiday-theme]");
  if (!button) return;
  state.holidayTheme = button.dataset.holidayTheme;
  applyHomeColor();
  saveState();
  $("#holiday-colors-dialog").close();
  showToast(`${holidayThemes[state.holidayTheme].label} colors applied.`);
});
$("#reset-holiday-colors").addEventListener("click", () => {
  if (!state.holidayTheme) return;
  state.holidayTheme = null;
  applyHomeColor();
  saveState();
  $("#holiday-colors-dialog").close();
  showToast("Holiday theme reset to your saved background.");
});
$("#close-holiday-colors").addEventListener("click", () => $("#holiday-colors-dialog").close());

function openProfileDialog() {
  $("#profile-name").value = state.displayName;
  $("#profile-dialog").showModal();
  $("#profile-name").focus();
}

document.querySelectorAll("[data-edit-profile]").forEach((button) => {
  button.addEventListener("click", openProfileDialog);
});
$("#close-profile").addEventListener("click", () => $("#profile-dialog").close());
$("#cancel-profile").addEventListener("click", () => $("#profile-dialog").close());
$("#close-person-profile").addEventListener("click", () => $("#person-profile-dialog").close());
$("#person-profile-dialog").addEventListener("close", () => {
  profileDialogPersonId = null;
});
$("#profile-name").addEventListener("input", (event) => event.currentTarget.setCustomValidity(""));
$("#profile-form").addEventListener("submit", (event) => {
  event.preventDefault();
  const nameInput = $("#profile-name");
  const displayName = nameInput.value.trim();
  if (!displayName) {
    nameInput.setCustomValidity("Enter a name to save your profile.");
    nameInput.reportValidity();
    return;
  }
  nameInput.setCustomValidity("");
  state.displayName = displayName;
  saveState();
  renderProfile();
  renderCommunity();
  $("#profile-dialog").close();
  showToast("Your profile name was updated.");
});

function openAddressDialog(personId) {
  const person = personFor(personId);
  if (!person) return;
  addressDialogPersonId = personId;
  $("#address-dialog-title").textContent = `Share your address with ${person.name}?`;
  $("#address-dialog-copy").textContent = "Only share a location you are comfortable giving this connection.";
  $("#address-confirmation").hidden = false;
  $("#address-entry").hidden = true;
  $("#address-input").value = state.addressShares[personId] || "";
  $("#address-dialog").showModal();
}

$("#close-address-dialog").addEventListener("click", () => $("#address-dialog").close());
$("#address-no").addEventListener("click", () => {
  $("#address-dialog").close();
  showToast("Your address was not shared.");
});
$("#address-yes").addEventListener("click", () => {
  $("#address-confirmation").hidden = true;
  $("#address-entry").hidden = false;
  $("#address-input").focus();
});
$("#cancel-address-entry").addEventListener("click", () => {
  $("#address-entry").hidden = true;
  $("#address-confirmation").hidden = false;
});
$("#address-form").addEventListener("submit", (event) => {
  event.preventDefault();
  const address = $("#address-input").value.trim();
  if (!address || !addressDialogPersonId) return;
  state.addressShares[addressDialogPersonId] = address;
  state.chats[addressDialogPersonId] = [
    ...(state.chats[addressDialogPersonId] || []),
    { text: `Shared address: ${address}`, mine: true, time: "just now" },
  ];
  saveState();
  $("#address-dialog").close();
  renderMessages();
  showToast("Your address was shared with this connection.");
});

function openLocationShareDialog(personId) {
  const person = personFor(personId);
  if (!person || !state.connections.includes(personId)) return;
  if (!navigator.geolocation) {
    showToast("Location sharing is not available in this browser.");
    return;
  }
  locationSharePersonId = personId;
  $("#location-share-copy").textContent = `Your location, rounded to about 100 meters, will be added to ${person.name}'s chat on this device. This demo does not send it to a server or another person.`;
  $("#location-share-dialog").showModal();
}

function getLocationErrorMessage(error) {
  switch (error.code) {
    case 1:
      return "Location access was denied. Nothing was shared.";
    case 2:
      return "Your location is unavailable. Nothing was shared.";
    case 3:
      return "Finding your location timed out. Nothing was shared.";
    default:
      return "Unable to determine your location. Nothing was shared.";
  }
}

function requestLocationShare(personId) {
  const person = personFor(personId);
  if (!person || !state.connections.includes(personId)) {
    showToast("That connection is no longer available.");
    return;
  }
  if (!window.isSecureContext) {
    showToast("Location sharing requires a secure connection (HTTPS).");
    return;
  }
  if (!navigator.geolocation) {
    showToast("Location sharing is not available in this browser.");
    return;
  }
  navigator.geolocation.getCurrentPosition(
    (position) => {
      if (!state.connections.includes(personId)) {
        showToast("That connection is no longer available. Nothing was shared.");
        return;
      }
      const location = `${position.coords.latitude.toFixed(3)}, ${position.coords.longitude.toFixed(3)}`;
      state.chats[personId] = [
        ...(state.chats[personId] || []),
        { text: `Shared approximate location: ${location}`, mine: true, time: "just now" },
      ];
      saveState();
      renderMessages();
      showToast(`Approximate location added to ${person.name}'s chat on this device.`);
    },
    (error) => showToast(getLocationErrorMessage(error)),
    { enableHighAccuracy: false, maximumAge: 0, timeout: 10000 },
  );
}

$("#confirm-location-share").addEventListener("click", () => {
  const personId = locationSharePersonId;
  $("#location-share-dialog").close();
  if (personId) requestLocationShare(personId);
});
$("#cancel-location-share").addEventListener("click", () => {
  locationSharePersonId = null;
  $("#location-share-dialog").close();
});
$("#close-location-share").addEventListener("click", () => {
  locationSharePersonId = null;
  $("#location-share-dialog").close();
});
$("#location-share-dialog").addEventListener("cancel", () => {
  locationSharePersonId = null;
});

document.addEventListener("click", async (event) => {
  const copyPostButton = event.target.closest("[data-copy-post]");
  if (copyPostButton) {
    const post = state.communityPosts.find((item) => item.id === copyPostButton.dataset.copyPost);
    if (!post) return;
    if (!navigator.clipboard?.writeText) {
      showToast("Copying messages isn't available in this browser.");
      return;
    }
    try {
      await navigator.clipboard.writeText(post.text);
      showToast("Message copied. Paste it wherever you like.");
    } catch {
      showToast("Couldn't copy the message. Check browser clipboard permissions and try again.");
    }
    return;
  }
  const deletePostButton = event.target.closest("[data-delete-post]");
  if (deletePostButton) {
    const postIndex = state.communityPosts.findIndex((post) => post.id === deletePostButton.dataset.deletePost);
    if (postIndex === -1 || !window.confirm("Delete this community message?")) return;
    if (activeCommunityReply?.id === deletePostButton.dataset.deletePost) clearCommunityReply();
    state.communityPosts.splice(postIndex, 1);
    saveState();
    renderCommunity();
    showToast("Your community message was deleted.");
    return;
  }
  const replyButton = event.target.closest("[data-reply-id]");
  if (replyButton) {
    activeCommunityReply = { id: replyButton.dataset.replyId, name: replyButton.dataset.replyName };
    $("#community-reply-copy").textContent = `Replying to ${activeCommunityReply.name}`;
    $("#community-reply-status").hidden = false;
    $("#community-input").focus();
    return;
  }
  const addressButton = event.target.closest("[data-address-person]");
  if (addressButton) {
    openAddressDialog(addressButton.dataset.addressPerson);
    return;
  }
  const locationButton = event.target.closest("[data-location-person]");
  if (locationButton) {
    openLocationShareDialog(locationButton.dataset.locationPerson);
    return;
  }
  const deleteConnectionButton = event.target.closest("[data-delete-connection]");
  if (deleteConnectionButton) {
    deleteConnection(deleteConnectionButton.dataset.deleteConnection);
    return;
  }
  const blockConnectionButton = event.target.closest("[data-toggle-block]");
  if (blockConnectionButton) {
    toggleConnectionBlock(blockConnectionButton.dataset.toggleBlock);
    return;
  }
  const profileButton = event.target.closest("[data-profile-id]");
  if (profileButton) {
    renderPersonProfile(profileButton.dataset.profileId);
    return;
  }
  const profileRequestButton = event.target.closest("#send-profile-request");
  if (profileRequestButton && profileDialogPersonId) {
    requestConnection(profileDialogPersonId);
    return;
  }
  const profileChatButton = event.target.closest("#open-profile-chat");
  if (profileChatButton && profileDialogPersonId) {
    const personId = profileDialogPersonId;
    $("#person-profile-dialog").close();
    activeChatId = personId;
    navigate("messages");
    return;
  }
  const requestButton = event.target.closest("[data-request-connect]");
  if (requestButton) {
    requestConnection(requestButton.dataset.requestConnect);
    return;
  }
  const nextChatButton = event.target.closest("[data-next-chat]");
  if (nextChatButton) {
    activeChatId = nextChatButton.dataset.nextChat;
    renderMessages();
    return;
  }
  const viewButton = event.target.closest("[data-view]");
  if (viewButton) {
    navigate(viewButton.dataset.view);
    return;
  }
  const chatButton = event.target.closest("[data-chat]");
  if (chatButton) {
    activeChatId = chatButton.dataset.chat;
    navigate("messages");
    renderMessages();
    return;
  }
  const connectButton = event.target.closest("[data-connect]");
  if (connectButton) {
    connectTo(connectButton.dataset.connect);
  }
});

$("#browse-matches").addEventListener("click", () => $("#matches-section").scrollIntoView({ behavior: "smooth" }));
$("#see-all-matches").addEventListener("click", () => $("#matches-section").scrollIntoView({ behavior: "smooth" }));
function openPreferences() {
  document.querySelectorAll('#preferences-form input[name="interest"]').forEach((input) => {
    input.checked = state.preferences.includes(input.value);
  });
  $("#preferences-dialog").showModal();
}

$("#edit-preferences").addEventListener("click", openPreferences);
$("#close-preferences").addEventListener("click", () => $("#preferences-dialog").close());
$("#cancel-preferences").addEventListener("click", () => $("#preferences-dialog").close());
$("#preferences-form").addEventListener("submit", (event) => {
  event.preventDefault();
  state.preferences = [...new FormData(event.currentTarget).getAll("interest")];
  saveState();
  renderMatches();
  $("#preferences-dialog").close();
  showToast("Your suggestions have been updated.");
});
$("#quick-match").addEventListener("click", () => {
  const suggestion = randomAvailablePerson();
  if (!suggestion) {
    showToast("You've met everyone in this demo. Check back for more people.");
    return;
  }
  connectTo(suggestion.id);
});

document.addEventListener("submit", (event) => {
  if (event.target.id === "chat-form") {
    event.preventDefault();
    const message = $("#chat-input").value.trim();
    if (!message || !activeChatId) return;
    state.chats[activeChatId] = [...(state.chats[activeChatId] || []), { text: message, mine: true, time: "just now" }];
    saveState();
    renderMessages();
    return;
  }
  if (event.target.id === "shared-task-form") {
    event.preventDefault();
    const input = $("#shared-task-input");
    const text = input.value.trim();
    if (!text || !activeChatId) return;
    state.tasks[activeChatId] = [...(state.tasks[activeChatId] || []), { text, done: false }];
    addChecklistActivity(activeChatId, `${state.displayName} added "${text}" to the shared checklist.`);
    showToast("Chore added. Activity is saved in this chat on this device.");
    saveState();
    renderChat();
    return;
  }
  if (event.target.id === "community-form") {
    event.preventDefault();
    const input = $("#community-input");
    const text = input.value.trim();
    if (!text) return;
    const post = { id: newCommunityPostId(), text };
    if (activeCommunityReply) {
      post.replyToId = activeCommunityReply.id;
      post.replyToName = activeCommunityReply.name;
    }
    state.communityPosts.unshift(post);
    clearCommunityReply();
    saveState();
    renderCommunity();
    input.focus();
    return;
  }
  if (event.target.id === "household-form") {
    event.preventDefault();
    const input = $("#household-input");
    const text = input.value.trim();
    if (!text) return;
    state.tasks.household = [...(state.tasks.household || []), { text, done: false }];
    saveState();
    renderHousehold();
  }
});

function clearCommunityReply() {
  activeCommunityReply = null;
  $("#community-reply-status").hidden = true;
  $("#community-reply-copy").textContent = "";
}

$("#cancel-community-reply").addEventListener("click", clearCommunityReply);

document.addEventListener("change", (event) => {
  if (event.target.matches("[data-task]") && activeChatId) {
    const index = Number(event.target.dataset.task);
    const tasks = state.tasks[activeChatId];
    if (tasks?.[index]) {
      const wasComplete = isChecklistComplete(tasks);
      tasks[index].done = event.target.checked;
      const isComplete = isChecklistComplete(tasks);
      if (!wasComplete && isComplete) {
        addChecklistActivity(activeChatId, `${state.displayName} completed the shared checklist.`);
        showToast("Shared checklist complete! Activity is saved in this chat on this device.");
      }
      saveState();
      renderChat();
    }
  }
  if (event.target.matches("[data-household-task]")) {
    const index = Number(event.target.dataset.householdTask);
    const tasks = state.tasks.household;
    if (tasks?.[index]) {
      tasks[index].done = event.target.checked;
      saveState();
      renderHousehold();
    }
  }
  if (event.target.id === "region-select") {
    state.region = event.target.value;
    state.regionManuallySelected = true;
    saveState();
    renderCommunity();
  }
});

renderConnections();
renderMatches();
renderProfile();
applyDeviceRegion();
renderCommunity();
renderHousehold();
scheduleCommunityHolidayRefresh();
document.body.classList.add("custom-background-active");
applyHomeColor();
