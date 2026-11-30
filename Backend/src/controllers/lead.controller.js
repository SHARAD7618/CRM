import leadModel from "../models/lead.model.js";

export async function createLead(req, res) {
    try {
        const {
            name,
            companyName,
            email,
            phone,
            website,
            source,
            industry,
            status,
            priority,
            assignedTo
        } = req.body;

        if (!name || !companyName) {
            return res.status(400).json({
                message: "name and companyName are required"
            })
        }

        const lead = await leadModel.create({
            name,
            companyName,
            email,
            phone,
            website,
            source,
            industry,
            status,
            priority,
            assignedTo,
            createdBy: req.user._id
        })

        return res.status(201).json({
            message: "Lead created successfully",
            lead
        })
    } catch (error) {
        if (error.name === "ValidationError") {
            return res.status(400).json({
                message: error.message
            })
        }

        console.error("createLead error:", error);
        return res.status(500).json({
            message: "Something went wrong while creating the lead"
        })
    }
}

export async function addLeadNote(req, res) {
    try {
        const text = typeof req.body.text === "string" ? req.body.text.trim() : "";
        if (!text) return res.status(400).json({ message: "Note text is required" });
        const lead = await leadModel.findOneAndUpdate(
            { _id: req.params.id, createdBy: req.user._id },
            { $push: { notes: { text } } },
            { new: true, runValidators: true }
        );
        if (!lead) return res.status(404).json({ message: "Lead not found" });
        return res.status(200).json({ message: "Note added successfully", lead });
    } catch (error) {
        if (error.name === "CastError") return res.status(400).json({ message: "Invalid lead id" });
        console.error("addLeadNote error:", error);
        return res.status(500).json({ message: "Something went wrong while adding the note" });
    }
}
export async function getLeads(req, res) {
    try {
        const filters = { ...(req.query || {}), ...(req.body || {}) };
        const { status, priority, source, industry, search } = filters;

        const requestedPage = Number(filters.page);
        const requestedLimit = Number(filters.limit);
        const page = Number.isInteger(requestedPage) && requestedPage > 0 ? requestedPage : 1;
        const limit = Number.isInteger(requestedLimit) && requestedLimit > 0 ? Math.min(requestedLimit, 100) : 20;
        const skip = (page - 1) * limit;

        const filter = { createdBy: req.user._id };

        if (status) {
            filter.status = status;
        }
        if (priority) {
            filter.priority = priority;
        }
        if (source) {
            filter.source = source;
        }
        if (industry) {
            filter.industry = industry;
        }
        if (search) {
            const safeSearch = search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
            filter.$or = [
                { name: { $regex: safeSearch, $options: "i" } },
                { companyName: { $regex: safeSearch, $options: "i" } },
                { email: { $regex: safeSearch, $options: "i" } }
            ];
        }

        const leads = await leadModel
            .find(filter)
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(limit);

        const total = await leadModel.countDocuments(filter);

        return res.status(200).json({
            message: "Leads fetched successfully",
            count: leads.length,
            total,
            page,
            limit,
            totalPages: Math.ceil(total / limit),
            leads
        });
    } catch (error) {
        console.error("getLeads error:", error);
        return res.status(500).json({
            message: "Something went wrong while fetching leads"
        });
    }
}
export async function getLeadById(req, res) {
    try {
        const leadId = req.params.id || req.body.id || req.query.id;
        if (!leadId) {
            return res.status(400).json({ message: "lead id is required" });
        }
        const lead = await leadModel.findOne({ _id: leadId, createdBy: req.user._id });

        if (!lead) {
            return res.status(404).json({
                message: "Lead not found"
            })
        }

        return res.status(200).json({
            message: "Lead fetched successfully",
            lead
        })
    } catch (error) {
        if (error.name === "CastError") {
            return res.status(400).json({
                message: "Invalid lead id"
            })
        }

        console.error("getLeadById error:", error);
        return res.status(500).json({
            message: "Something went wrong while fetching the lead"
        })
    }
}
export async function updateLead(req, res) {
    try {
        
        const { createdBy, ...updateData } = req.body;

        const lead = await leadModel.findOneAndUpdate(
            { _id: req.params.id, createdBy: req.user._id },
            updateData,
            { new: true, runValidators: true }
        );

        if (!lead) {
            return res.status(404).json({
                message: "Lead not found"
            })
        }

        return res.status(200).json({
            message: "Lead updated successfully",
            lead
        })
    } catch (error) {
        if (error.name === "ValidationError") {
            return res.status(400).json({
                message: error.message
            })
        }

        if (error.name === "CastError") {
            return res.status(400).json({
                message: "Invalid lead id"
            })
        }

        console.error("updateLead error:", error);
        return res.status(500).json({
            message: "Something went wrong while updating the lead"
        })
    }
}
export async function deleteLead(req, res) {
    try {
        const lead = await leadModel.findOneAndDelete({ _id: req.params.id, createdBy: req.user._id });

        if (!lead) {
            return res.status(404).json({
                message: "Lead not found"
            })
        }

        return res.status(200).json({
            message: "Lead deleted successfully"
        })
    } catch (error) {
        if (error.name === "CastError") {
            return res.status(400).json({
                message: "Invalid lead id"
            })
        }

        console.error("deleteLead error:", error);
        return res.status(500).json({
            message: "Something went wrong while deleting the lead"
        })
    }
}
