const PDFDocument = require('pdfkit');
const fs = require('fs');
const path = require('path');

async function generatePolicyPDF(passportData, vehicleData, policyNumber) {
  return new Promise((resolve, reject) => {
    try {
      const doc = new PDFDocument();
      const filePath = path.join('./temp', `policy_${policyNumber}.pdf`);
      
      if (!fs.existsSync('./temp')) {
        fs.mkdirSync('./temp');
      }
      
      const writeStream = fs.createWriteStream(filePath);
      doc.pipe(writeStream);

      doc.fontSize(20).text('CAR INSURANCE POLICY', { align: 'center' });
      doc.moveDown();
      doc.fontSize(12).text(`Policy Number: ${policyNumber}`);
      doc.text(`Date of Issue: ${new Date().toLocaleDateString()}`);
      doc.moveDown();
      doc.fontSize(14).text('Policyholder Information:', { underline: true });
      doc.fontSize(12).text(`Full Name: ${passportData.fullName}`);
      doc.text(`Date of Birth: ${passportData.dateOfBirth}`);
      doc.text(`Passport Number: ${passportData.passportNumber}`);
      doc.text(`Country: ${passportData.country}`);
      doc.moveDown();
      doc.fontSize(14).text('Vehicle Information:', { underline: true });
      doc.fontSize(12).text(`Make & Model: ${vehicleData.make} ${vehicleData.model}`);
      doc.text(`Year: ${vehicleData.year}`);
      doc.text(`VIN: ${vehicleData.vin}`);
      doc.text(`Registration Number: ${vehicleData.registrationNumber}`);
      doc.text(`Color: ${vehicleData.color || 'N/A'}`);
      doc.moveDown();
      doc.fontSize(14).text('Coverage Details:', { underline: true });
      doc.fontSize(12).text(`Coverage Type: Comprehensive`);
      doc.text(`Total Premium: 100 USD`);
      doc.text(`Policy Duration: 1 Year`);
      doc.moveDown();
      doc.fontSize(14).text('Terms & Conditions:', { underline: true });
      doc.fontSize(11).text(
        `This policy is valid for one year from the date of issue.\n` +
        `The insured agrees to comply with all applicable traffic and insurance regulations.\n` +
        `In case of an accident, the insured must report the incident within 24 hours.\n`
      );
      doc.moveDown();
      doc.text('-------------------------------');
      doc.text('Insurance Company Signature');
      
      doc.end();

      writeStream.on('finish', () => resolve(filePath));
      writeStream.on('error', reject);
    } catch (error) {
      reject(error);
    }
  });
}

module.exports = {
  generatePolicyPDF
};
