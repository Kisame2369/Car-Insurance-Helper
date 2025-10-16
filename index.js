require('dotenv').config();
const { Telegraf } = require('telegraf');
const { extractPassportData, extractVehicleData } = require('./utils/mindee');
const { downloadPhoto, cleanupFile } = require('./utils/telegram');
const { message } = require('telegraf/filters');
const { generatePolicyPDF } = require('./utils/pdfkit');
const {
  generateWelcomeMessage,
  handleConfirmationMessage,
  handlePriceObjection,
  handleUnexpectedMessage,
  handleErrorMessage,
} = require('./utils/groq');

const bot = new Telegraf(process.env.TELEGRAM_BOT_TOKEN);

const userSessions = {};

// start
bot.start(async (ctx) => {
  const userId = ctx.from.id;
  const userName = ctx.from.first_name;

  userSessions[userId] = {
    step: 'waiting_passport',
    passportPhoto: null,
    vehicleRegPhoto: null,
  };

  const welcomeMessage = await generateWelcomeMessage(userName);
  ctx.reply(welcomeMessage);
});

// handle photo messages
bot.on(message('photo'), async (ctx) => {
  const userId = ctx.from.id;
  const session = userSessions[userId];

  if (!session) {
    return ctx.reply('Please start the conversation with /start command first.');
  }

  const photo = ctx.message.photo[ctx.message.photo.length - 1];

  if (session.step === 'waiting_passport') {
    session.passportPhoto = photo.file_id;
    session.step = 'waiting_vehicle';

    await ctx.reply('Passport photo received! Thank you.');
    await ctx.reply('Now, please send me a photo of your vehicle identification document.');
  } else if (session.step === 'waiting_vehicle') {
    session.vehiclePhoto = photo.file_id;
    session.step = 'documents_received';

    await ctx.reply('Vehicle document received! Thank you.');
    await ctx.reply('Processing your documents... Please wait.');

    try {
      // get photo files
      const passportPath = await downloadPhoto(bot, session.passportPhoto);
      console.log('Passport photo downloaded');

      const vehiclePath = await downloadPhoto(bot, session.vehiclePhoto);
      console.log('Vehicle photo downloaded');

      // get photo data
      await ctx.reply('Extracting passport data...');
      const passportData = await extractPassportData(passportPath);
      console.log('Passport data extracted:', passportData);

      await ctx.reply('Extracting vehicle data...');
      const vehicleData = await extractVehicleData(vehiclePath);
      console.log('Vehicle data extracted:', vehicleData);

      session.passportData = passportData;
      session.vehicleData = vehicleData;
      session.step = 'awaiting_confirmation';

      // user data
      const dataMessage = `
Extracted Information:

Passport Data:
Name: ${passportData.fullName}
Date of Birth: ${passportData.dateOfBirth}
Passport Number: ${passportData.passportNumber}
Country: ${passportData.country}
Expiry Date: ${passportData.expiryDate}

Vehicle Data:
VIN: ${vehicleData.vin}
Registration Number: ${vehicleData.registrationNumber}
Year: ${vehicleData.year}
Make: ${vehicleData.make}
Model: ${vehicleData.model}
Color: ${vehicleData.color}
Owner Name: ${vehicleData.ownerName}
Registration Date: ${vehicleData.registrationDate}
Expiry Date: ${vehicleData.expiryDate}
Engine Number: ${vehicleData.engineNumber}
Chassis Number: ${vehicleData.chassisNumber}

Is this information correct? Please reply:
"Yes" - if everything is correct
"No" - if you need to resubmit documents
`;
      await ctx.reply(dataMessage);

      cleanupFile(passportPath);
      cleanupFile(vehiclePath);
    } catch (error) {
      console.error('Error processing documents:', error);
      const errorMessage = await handleErrorMessage('document_processing');
      await ctx.reply(errorMessage);
      session.step = 'waiting_passport';
    }
  } else {
    ctx.reply('All documents have already been received. Please wait for processing.');
  }
});

// handle non-photo messages
bot.on(message('text'), async (ctx) => {
  const userId = ctx.from.id;
  const session = userSessions[userId];

  if (!session) {
    return ctx.reply('Please start with /start command.');
  }

  const userText = ctx.message.text.toLowerCase().trim();

  // data confirmation step
  if (session.step === 'awaiting_confirmation') {
    const confirmation = await handleConfirmationMessage(userText);

    if (confirmation === 'yes') {
      session.step = 'awaiting_price_confirmation';
      await ctx.reply('Great! Your data has been confirmed.');
      await ctx.reply(
        'The insurance price is: $100 USD\n' +
          'Do you agree with this price?\n' +
          'Reply "Yes" to proceed or "No" if you disagree'
      );
    } else if (confirmation === 'no') {
      session.step = 'waiting_passport';
      session.passportPhoto = null;
      session.vehiclePhoto = null;
      session.passportData = null;
      session.vehicleData = null;

      await ctx.reply("No problem! Let's try again.");
      await ctx.reply('Please send a new photo of your passport.');
    } else {
      const aiResponse = await handleUnexpectedMessage(userText, 'data_confirmation');
      await ctx.reply(aiResponse);
    }
    return;
  }

  // price confirmation step
  if (session.step === 'awaiting_price_confirmation') {
    const confirmation = await handleConfirmationMessage(userText);

    if (confirmation === 'yes') {
      // policy generation step
      session.step = 'generating_policy';
      await ctx.reply('Excellent! Processing your insurance policy...');

      try {
        const policyNumber = `POL-${Date.now()}`;
        const pdfPath = await generatePolicyPDF(
          session.passportData,
          session.vehicleData,
          policyNumber
        );

        await ctx.replyWithDocument({
          source: pdfPath,
          filename: `insurance_policy_${policyNumber}.pdf`,
        });
        cleanupFile(pdfPath);

        await ctx.reply(
          `Congratulations! Your car insurance policy has been successfully issued!\n` +
            `Policy Number: ${policyNumber}\n` +
            `Amount Paid: $100 USD\n\n` +
            `Thank you for choosing our insurance service!\n` +
            `If you need a new policy, just send /start`
        );

        session.step = 'completed';
      } catch (error) {
        console.error('Error generating policy:', error);
        const errorMessage = await handleErrorMessage('policy_generation');
        await ctx.reply(errorMessage);
      }
    } else if (confirmation === 'no') {
      const aiResponse = await handlePriceObjection(userText);
      await ctx.reply(aiResponse);
    } else {
      const aiResponse = await handleUnexpectedMessage(userText, 'price_confirmation');
      await ctx.reply(aiResponse);
    }
    return;
  }

  if (session.step === 'waiting_passport' || session.step === 'waiting_vehicle') {
    const documentType = session.step === 'waiting_passport' ? 'passport' : 'vehicle';
    const aiResponse = await handleUnexpectedMessage(userText, `waiting_${documentType}`);
    await ctx.reply(aiResponse);
    return;
  }

  const aiResponse = await handleUnexpectedMessage(userText, session.step);
  await ctx.reply(aiResponse);
});

// bot launch
bot.launch()
  .then(() => console.log('Bot is running'))
  .catch((err) => console.error('Error starting bot:', err));

// shutdown
process.once('SIGINT', () => bot.stop('SIGINT'));
process.once('SIGTERM', () => bot.stop('SIGTERM'));
