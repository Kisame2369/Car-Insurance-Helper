const mindee = require('mindee');
require('dotenv').config();

const mindeeClient = new mindee.ClientV2({ 
  apiKey: process.env.MINDEE_V2_API_KEY 
});

const PASSPORT_MODEL_ID = process.env.PASSPORT_MODEL_ID;

//get passport data

async function extractPassportData(filePath) {
  try {
    const inputSource = new mindee.PathInput({ inputPath: filePath });
    
    const inferenceParams = {
      modelId: PASSPORT_MODEL_ID
    };
    
    const response = await mindeeClient.enqueueAndGetInference(
      inputSource,
      inferenceParams
    );
    
    console.log('Passport response:', response.inference.toString());
    
    const fields = response.rawHttp.inference.result.fields;
    
    return {
      fullName: `${fields.given_names?.value || ''} ${fields.surnames?.value || ''}`.trim(),
      dateOfBirth: fields.date_of_birth?.value || '',
      passportNumber: fields.passport_number?.value || '',
      country: fields.issuing_country?.value || '',
      expiryDate: fields.date_of_expiry?.value || '',
    };
  } catch (error) {
    console.error('Error extracting passport data:', error);
    throw error;
  }
};

// get car data

async function extractVehicleData(filePath) {
  try {
    console.log('Simulating vehicle data extraction from:', filePath);
    

    await new Promise(resolve => setTimeout(resolve, 1500));
    
    const data = {
      vin: 'WBAPH5C51BFY12345',
      registrationNumber: 'AB-123-CD',
      year: '2020',
      make: 'Toyota',
      model: 'Camry',
      color: 'Silver',
      ownerName: 'John Doe',
      registrationDate: '2020-05-15',
      expiryDate: '2025-05-15',
      engineNumber: 'ENG123456789',
      chassisNumber: 'CHS987654321'
    };
    
    console.log('Vehicle data extracted:', data);
    
    return data;
  } catch (error) {
    console.error('Error extracting vehicle data:', error);
    throw error;
  }
};

module.exports = {
  extractPassportData,
  extractVehicleData
};