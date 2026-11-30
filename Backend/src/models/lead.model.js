import mongoose from "mongoose";
import {
  LEAD_SOURCES,
  LEAD_STATUSES,
  LEAD_PRIORITIES,
  LEAD_INDUSTRIES,
} from "../constants/lead.constants.js";

const leadSchema = new mongoose.Schema(
  {
    // Basic details
    name: {
      type: String,
      required: [true, "name is required"],
      trim: true,
    },
    companyName: {
      type: String,
      required: [true, "company name is required"],
      trim: true,
    },
    email: {
      type: String,
      trim: true,
      lowercase: true,
    },
    phone: {
      type: String,
      trim: true,
       
      match: [/^[0-9]{10}$/, "phone number must be exactly 10 digits"],
    },
    website: {
      type: String,
      trim: true,
    },

    // Lead details
    source: {
      type: String,
      enum: LEAD_SOURCES,
      default: "Other",
    },
    industry: {
      type: String,
      enum: LEAD_INDUSTRIES,
      default: "Other",
    },
    status: {
      type: String,
      enum: LEAD_STATUSES,
      default: "New",
    },
    priority: {
      type: String,
      enum: LEAD_PRIORITIES,
      default: "Medium",
    },
    followUpDate: { type: Date },
    notes: [{
      text: { type: String, required: true, trim: true },
      createdAt: { type: Date, default: Date.now },
    }],

    // CRM information
    assignedTo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "createdBy is required"],
    },
  },
  { timestamps: true }
);

export default mongoose.model("Lead", leadSchema);
