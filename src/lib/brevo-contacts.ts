interface BrevoWelcomeContact {
  email: string;
  fullName: string | null;
}

export async function addNewUserToBrevoWelcomeList(user: BrevoWelcomeContact): Promise<void> {
  const apiKey = process.env.BREVO_API_KEY;
  if (!apiKey) {
    throw new Error("BREVO_API_KEY is not configured");
  }

  const listId = Number(process.env.BREVO_WELCOME_LIST_ID || "2");
  if (!Number.isSafeInteger(listId) || listId < 1) {
    throw new Error("BREVO_WELCOME_LIST_ID must be a positive integer");
  }

  const email = user.email.trim().toLowerCase();
  const nameParts = (user.fullName || "").trim().split(/\s+/).filter(Boolean);
  const firstName = nameParts.shift() || email.split("@")[0];

  const response = await fetch("https://api.brevo.com/v3/contacts", {
    method: "POST",
    headers: {
      "api-key": apiKey,
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify({
      email,
      attributes: {
        FIRSTNAME: firstName,
        LASTNAME: nameParts.join(" "),
      },
      listIds: [listId],
      updateEnabled: true,
    }),
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error(`Brevo contact sync failed with HTTP ${response.status}`);
  }
}
