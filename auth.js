import { createClient } from "https://esm.sh/@supabase/supabase-js@2.117.1";

const supabase = createClient(
  "https://alyzpwzhsfdfzcvburlp.supabase.co",
  "sb_publishable_GWgCa4ROhkEoVLwgGnSU4Q_xGu44qVL"
);
const $ = (id) => document.getElementById(id);
const state = { mode: "battle_royale", map: "lion_island", authMode: "login", user: null };
const modal = $("modal");
const form = $("authForm");
const feedback = $("authFeedback");

function show(title, message) {
  form.hidden = true;
  $("modalTitle").textContent = title;
  $("modalText").textContent = message;
  modal.classList.add("show");
}
function showAuth(mode) {
  state.authMode = mode;
  form.hidden = false;
  $("nameLabel").hidden = mode !== "signup";
  $("modalTitle").textContent = mode === "signup" ? "CREATE OPERATIVE" : "PLAYER LOGIN";
  $("modalText").textContent = mode === "signup"
    ? "Create your GALAXY FIRE 1 player account."
    : "Sign in to load your player profile.";
  feedback.textContent = "";
  $("authSubmit").textContent = mode === "signup" ? "CREATE ACCOUNT" : "LOGIN";
  $("authPassword").autocomplete = mode === "signup" ? "new-password" : "current-password";
  modal.classList.add("show");
}
function setSignedIn(user) {
  state.user = user;
  $("accountBtn").textContent = user
    ? (user.user_metadata?.display_name || user.email?.split("@")[0] || "PLAYER")
    : "ACCOUNT ↗";
}
async function loadPlayer(user) {
  const [profileResult, walletResult] = await Promise.all([
    supabase.from("player_profiles").select("display_name").eq("user_id", user.id).maybeSingle(),
    supabase.from("player_wallets").select("diamonds").eq("user_id", user.id).maybeSingle()
  ]);
  if (walletResult.data?.diamonds !== undefined) {
    $("diamonds").textContent = String(walletResult.data.diamonds);
  }
  if (profileResult.data?.display_name) {
    document.querySelector(".hero-tag strong").textContent =
      "OPERATIVE // " + profileResult.data.display_name.toUpperCase();
  }
}

document.querySelectorAll(".mode").forEach((button) => button.addEventListener("click", () => {
  document.querySelectorAll(".mode").forEach((item) => item.classList.remove("active"));
  button.classList.add("active");
  state.mode = button.dataset.mode;
}));
document.querySelectorAll(".map").forEach((button) => button.addEventListener("click", () => {
  document.querySelectorAll(".map").forEach((item) => item.classList.remove("active"));
  button.classList.add("active");
  state.map = button.dataset.map;
  window.dispatchEvent(new CustomEvent("gf1-map-change", { detail: { map: state.map } }));
}));
$("playBtn").addEventListener("click", () => {
  // Guest access is deliberately local: no email, password, or Supabase account required.
  state.user = { isGuest: true, user_metadata: { display_name: "Guest Operative" } };
  $("accountBtn").textContent = "GUEST OPERATIVE";
  $("accountBtn").title = "Playing without an account";
  show(
    "GUEST MODE SELECTED",
    state.mode.replace("_", " ").toUpperCase() + " · " +
    state.map.replace("_", " ").toUpperCase() +
    ". You can enter as a guest without creating an account. The actual playable match world, movement, shooting and bots are still being built."
  );
});
$("loginBtn").addEventListener("click", () => showAuth("login"));
$("createBtn").addEventListener("click", () => showAuth("signup"));
$("accountBtn").addEventListener("click", async () => {
  if (!state.user) return showAuth("login");
  const { error } = await supabase.auth.signOut();
  if (error) return show("SIGN OUT ERROR", error.message);
  setSignedIn(null);
  show("SIGNED OUT", "Your player session has ended.");
});
form.addEventListener("submit", async (event) => {
  event.preventDefault();
  const submit = $("authSubmit");
  submit.disabled = true;
  feedback.textContent = "Connecting securely…";
  try {
    const email = $("authEmail").value.trim();
    const password = $("authPassword").value;
    if (state.authMode === "signup") {
      const displayName = $("authName").value.trim() || "Player";
      const { data, error } = await supabase.auth.signUp({
        email, password, options: { data: { display_name: displayName } }
      });
      if (error) throw error;
      if (data.session && data.user) {
        setSignedIn(data.user);
        await loadPlayer(data.user);
        show("ACCOUNT CREATED", "Welcome to GALAXY FIRE 1, " + displayName + ".");
      } else {
        form.hidden = true;
        $("modalText").textContent = "Check your email for the confirmation link, then return here to log in.";
        feedback.textContent = "Confirmation email requested.";
      }
    } else {
      const { data, error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) throw error;
      setSignedIn(data.user);
      await loadPlayer(data.user);
      show("WELCOME BACK", "Signed in as " + (data.user.email || "player") + ".");
    }
  } catch (error) {
    feedback.textContent = error?.message || "Authentication failed. Please try again.";
  } finally {
    submit.disabled = false;
  }
});
$("closeModal").addEventListener("click", () => modal.classList.remove("show"));
modal.addEventListener("click", (event) => {
  if (event.target === modal) modal.classList.remove("show");
});
supabase.auth.onAuthStateChange((_event, session) => {
  setSignedIn(session?.user || null);
  if (session?.user) loadPlayer(session.user).catch(() => {});
});
const { data: { session } } = await supabase.auth.getSession();
if (session?.user) {
  setSignedIn(session.user);
  loadPlayer(session.user).catch(() => {});
}
const model = $("heroModel");
if (model) model.addEventListener("error", () => {
  document.querySelector(".hero-tag strong").textContent = "3D ASSET UNAVAILABLE";
});
