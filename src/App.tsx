const BACKEND_URL = "https://projekt-est1.onrender.com/api/responses/bulk";
const WEBHOOK_SECRET = "sze-forms-webhook-2026";
const SURVEY_NUMBER = "01";

function onFormSubmit(e) {
  if (!e || !e.response) {
    Logger.log("Figyelem: nincs eseményobjektum (e.response). Manuális futtatásnál ez normális, éles kitöltésnél az aktiváló adja át.");
    return;
  }

  const itemResponses = e.response.getItemResponses();
  const answers = [];
  let anonToken = "ismeretlen";

  for (let i = 0; i < itemResponses.length; i++) {
    const question = itemResponses[i].getItem().getTitle();
    const rawVal = itemResponses[i].getResponse();
    const answer = Array.isArray(rawVal) ? rawVal.join(", ") : String(rawVal ?? "");

    if (question.toLowerCase().includes("anonim")) {
      anonToken = answer.trim() || "ismeretlen";
    } else {
      answers.push({ question: question, answer: answer });
    }
  }

  const response = UrlFetchApp.fetch(BACKEND_URL, {
    method: "post",
    contentType: "application/json",
    muteHttpExceptions: true,
    payload: JSON.stringify({
      secret: WEBHOOK_SECRET,
      anon_user_token: anonToken,
      survey_number: SURVEY_NUMBER,
      answers: answers,
    }),
  });

  Logger.log("HTTP státusz: " + response.getResponseCode());
  Logger.log("Válasz: " + response.getContentText());
}
