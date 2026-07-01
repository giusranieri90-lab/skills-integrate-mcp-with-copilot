document.addEventListener("DOMContentLoaded", () => {
  const activitiesList = document.getElementById("activities-list");
  const activitySelect = document.getElementById("activity");
  const signupForm = document.getElementById("signup-form");
  const messageDiv = document.getElementById("message");
  const loginForm = document.getElementById("login-form");
  const loginContainer = document.getElementById("login-container");
  const dashboardContainer = document.getElementById("dashboard-container");
  const dashboardTitle = document.getElementById("dashboard-title");
  const dashboardSummary = document.getElementById("dashboard-summary");
  const dashboardActions = document.getElementById("dashboard-actions");

  let authHeader = null;

  function showMessage(text, type) {
    messageDiv.textContent = text;
    messageDiv.className = type;
    messageDiv.classList.remove("hidden");
    setTimeout(() => {
      messageDiv.classList.add("hidden");
    }, 5000);
  }

  function showDashboard(user, dashboard) {
    dashboardTitle.textContent = `${dashboard.title} for ${user.name}`;
    dashboardSummary.textContent = dashboard.summary;
    dashboardActions.innerHTML = "";
    dashboard.actions.forEach((action) => {
      const item = document.createElement("li");
      item.textContent = action;
      dashboardActions.appendChild(item);
    });
    dashboardContainer.classList.remove("hidden");
    loginContainer.classList.add("hidden");
  }

  async function fetchDashboard() {
    if (!authHeader) {
      return;
    }

    try {
      const response = await fetch("/dashboard", {
        headers: { Authorization: authHeader },
      });
      if (!response.ok) {
        const result = await response.json();
        throw new Error(result.detail || "Unable to load dashboard");
      }
      const data = await response.json();
      showDashboard(data.user, data.dashboard);
    } catch (error) {
      console.error("Error fetching dashboard:", error);
      showMessage(error.message, "error");
    }
  }

  async function fetchActivities() {
    try {
      const response = await fetch("/activities");
      const activities = await response.json();

      activitiesList.innerHTML = "";
      activitySelect.innerHTML = "<option value=\"\">-- Select an activity --</option>";

      Object.entries(activities).forEach(([name, details]) => {
        const activityCard = document.createElement("div");
        activityCard.className = "activity-card";

        const spotsLeft = details.max_participants - details.participants.length;

        const participantsHTML =
          details.participants.length > 0
            ? `<div class="participants-section">
              <h5>Participants:</h5>
              <ul class="participants-list">
                ${details.participants
                  .map(
                    (email) =>
                      `<li><span class="participant-email">${email}</span><button class="delete-btn" data-activity="${name}" data-email="${email}">❌</button></li>`
                  )
                  .join("")}
              </ul>
            </div>`
            : `<p><em>No participants yet</em></p>`;

        activityCard.innerHTML = `
          <h4>${name}</h4>
          <p>${details.description}</p>
          <p><strong>Schedule:</strong> ${details.schedule}</p>
          <p><strong>Availability:</strong> ${spotsLeft} spots left</p>
          <div class="participants-container">
            ${participantsHTML}
          </div>
        `;

        activitiesList.appendChild(activityCard);

        const option = document.createElement("option");
        option.value = name;
        option.textContent = name;
        activitySelect.appendChild(option);
      });

      document.querySelectorAll(".delete-btn").forEach((button) => {
        button.addEventListener("click", handleUnregister);
      });
    } catch (error) {
      activitiesList.innerHTML =
        "<p>Failed to load activities. Please try again later.</p>";
      console.error("Error fetching activities:", error);
    }
  }

  async function handleUnregister(event) {
    const button = event.target;
    const activity = button.getAttribute("data-activity");
    const email = button.getAttribute("data-email");

    try {
      const response = await fetch(
        `/activities/${encodeURIComponent(activity)}/unregister?email=${encodeURIComponent(email)}`,
        {
          method: "DELETE",
        }
      );

      const result = await response.json();

      if (response.ok) {
        showMessage(result.message, "success");
        fetchActivities();
      } else {
        showMessage(result.detail || "An error occurred", "error");
      }
    } catch (error) {
      showMessage("Failed to unregister. Please try again.", "error");
      console.error("Error unregistering:", error);
    }
  }

  signupForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const email = document.getElementById("email").value;
    const activity = document.getElementById("activity").value;

    try {
      const response = await fetch(
        `/activities/${encodeURIComponent(activity)}/signup?email=${encodeURIComponent(email)}`,
        {
          method: "POST",
        }
      );

      const result = await response.json();

      if (response.ok) {
        showMessage(result.message, "success");
        signupForm.reset();
        fetchActivities();
      } else {
        showMessage(result.detail || "An error occurred", "error");
      }
    } catch (error) {
      showMessage("Failed to sign up. Please try again.", "error");
      console.error("Error signing up:", error);
    }
  });

  loginForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const username = document.getElementById("username").value;
    const password = document.getElementById("password").value;
    authHeader = `Basic ${btoa(`${username}:${password}`)}`;

    try {
      const response = await fetch("/auth/login", {
        headers: {
          Authorization: authHeader,
        },
      });

      const result = await response.json();

      if (response.ok) {
        showMessage(result.message, "success");
        await fetchDashboard();
      } else {
        authHeader = null;
        showMessage(result.detail || "Invalid login", "error");
      }
    } catch (error) {
      authHeader = null;
      showMessage("Login failed. Please try again.", "error");
      console.error("Error logging in:", error);
    }
  });

  fetchActivities();
});
