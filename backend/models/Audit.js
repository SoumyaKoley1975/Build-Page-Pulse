import mongoose from 'mongoose';

const auditSchema = new mongoose.Schema({
  url: {
    type: String,
    required: true,
    trim: true,
  },
  status: {
    type: String,
    enum: ['success', 'failed'],
    required: true,
  },
  statusCode: {
    type: Number,
  },
  responseTime: {
    type: Number, // in milliseconds
  },
  title: {
    type: String,
    default: '',
  },
  metaDescription: {
    type: String,
    default: '',
  },
  h1Count: {
    type: Number,
    default: 0,
  },
  imagesTotal: {
    type: Number,
    default: 0,
  },
  imagesMissingAlt: {
    type: Number,
    default: 0,
  },
  wordCount: {
    type: Number,
    default: 0,
  },
  errorMessage: {
    type: String,
    default: '',
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

const Audit = mongoose.model('Audit', auditSchema);
export default Audit;
