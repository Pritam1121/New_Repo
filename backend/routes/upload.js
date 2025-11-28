const XLSX = require('xlsx');
const fs = require('fs');
const { Product, validateProduct } = require('../models/Product');

module.exports = async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'No file uploaded' });

    const workbook = XLSX.readFile(req.file.path);
    const sheetName = workbook.SheetNames[0];
    const worksheet = workbook.Sheets[sheetName];
    const data = XLSX.utils.sheet_to_json(worksheet, { header: 1 });

    fs.unlinkSync(req.file.path);

    if (data.length < 2) return res.status(400).json({ error: 'Excel must have headers and data' });

    const headers = data[0];
    const rows = data.slice(1);
    const dbColumns = ['name', 'price', 'category', 'email'];

    let columnMapping = {};
    try {
      const mappingStr = req.body.mapping;
      if (mappingStr) {
        columnMapping = JSON.parse(mappingStr);
      }
    } catch (parseErr) {
      return res.status(400).json({ error: 'Invalid mapping format: ' + parseErr.message });
    }

    const mappedData = rows.map(row => {
      const product = {};
      headers.forEach((header, i) => {
        const dbCol = columnMapping[header];
        if (dbCol && dbColumns.includes(dbCol)) {
          let value = row[i];
          if (dbCol === 'price') value = parseFloat(value);
          product[dbCol] = value;
        }
      });
      return product;
    }).filter(product => Object.keys(product).length > 0);

    const validData = [];
    const errors = [];
    mappedData.forEach((product, index) => {
      const { error } = validateProduct(product);
      if (error) {
        errors.push(`Row ${index + 1}: ${error.details[0].message}`);
      } else {
        validData.push(product);
      }
    });

    if (errors.length > 0) {
      return res.status(400).json({ errors, validCount: validData.length });
    }

    const results = await Product.insertMany(validData, { ordered: false });

    res.json({ 
      message: 'Data uploaded successfully to MongoDB', 
      count: results.length, 
      inserted: results 
    });

  } catch (error) {
    console.error('Upload error:', error);
    res.status(500).json({ error: error.message });
  }
};