const mongoose = require('mongoose');
const Joi = require('joi');

const productSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, minlength: 3 },
  price: { type: Number, required: true, min: 0.01 },
  category: { 
    type: String, 
    required: true, 
    enum: ['Electronics', 'Clothing', 'Books'] 
  },
  email: { 
    type: String, 
    required: false, 
    match: [/^\S+@\S+\.\S+$/, 'Please provide a valid email'] 
  }
}, { timestamps: true });

const validateProduct = (product) => {
  const schema = Joi.object({
    name: Joi.string().min(3).required(),
    price: Joi.number().positive().required(),
    category: Joi.string().valid('Electronics', 'Clothing', 'Books').required(),
    email: Joi.string().email().optional()
  });
  return schema.validate(product);
};

module.exports = { Product: mongoose.model('Product', productSchema), validateProduct };