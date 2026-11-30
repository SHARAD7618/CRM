import { Router } from "express";

import { authMiddleware } from "../middlewares/auth.middleware.js";
import * as leadController from "../controllers/lead.controller.js"



    const leadRouter = Router();

    leadRouter.use(authMiddleware)

    leadRouter.post("/create-lead",leadController.createLead)
    leadRouter.post("/get-lead",leadController.getLeads)
    leadRouter.post("/getleadby-id", leadController.getLeadById)
    leadRouter.patch("/:id", leadController.updateLead)
    leadRouter.post("/:id/notes", leadController.addLeadNote)
    leadRouter.delete("/:id",leadController.deleteLead)

    export default leadRouter;

