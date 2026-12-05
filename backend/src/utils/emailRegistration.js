// Disable internal registration emails during the data protection review.
async function sendNewRegistrationNotification() {
  return { success: true, skipped: true };
}

module.exports = { sendNewRegistrationNotification };
