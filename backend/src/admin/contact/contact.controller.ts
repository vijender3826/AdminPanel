import { Request, Response } from "express";
import { WebContact } from "../../modals/webContact.model";
import ApiResponse from "../../utils/ApiResponse";
import { sendContactMail } from "../../utils/contactEmail";

/**
 * CREATE contact message
 */
export const createContact = async (req: Request, res: Response): Promise<void> => {
  try {
    const { name, email, phone, message } = req.body;

    // Validation
    if (!name || !email || !phone || !message) {
      res.status(400).json({
        success: false,
        message: "Missing required fields: name, email, phone, message",
      });
      return;
    }

    const fields = [name, email, phone, message];
    if (fields.some((v) => typeof v !== "string") || !/^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(email.trim()) ||
        name.length > 120 || email.length > 200 || phone.length > 30 || message.length > 5000) {
      res.status(400).json({ success: false, message: "Please check the details and try again." });
      return;
    }

    const contact = await WebContact.create({
      name,
      email,
      phone,
      message,
      status: "pending",
    });

    // Sent in the background so the visitor never waits for the mail server.
    void sendContactMail({ name: contact.name, email: contact.email, phone: contact.phone, message: contact.message });

    res.status(201).json({
      success: true,
      data: contact,
      message: "Contact message received successfully. We will respond soon.",
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Error creating contact",
      error: error instanceof Error ? error.message : "Unknown error",
    });
  }
};

/**
 * GET all contact messages with filters
 * Query params: ?status=pending&page=1&limit=10
 */
export const getAllContacts = async (req: Request, res: Response): Promise<void> => {
  try {
    const { status, page = 1, limit = 10 } = req.query;

    const skip = (Number(page) - 1) * Number(limit);

    // Build filter object
    const filter: any = {};

    if (status) {
      filter.status = status;
    }

    const contacts = await WebContact.find(filter)
      .skip(skip)
      .limit(Number(limit))
      .sort({ createdAt: -1 });

    const totalItems = await WebContact.countDocuments(filter);
    const totalPages = Math.ceil(totalItems / Number(limit));

    res.status(200).json(
      new ApiResponse(
        200,
        {
          result: contacts,
          pagination: {
            totalItems,
            totalPages,
            currentPage: Number(page),
            itemsPerPage: Number(limit),
          },
          filters: { status: status || "all" },
        },
        "Contacts fetched successfully"
      )
    );
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Error fetching contacts",
      error: error instanceof Error ? error.message : "Unknown error",
    });
  }
};

/**
 * GET single contact by ID
 */
export const getContactById = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;

    const contact = await WebContact.findById(id);

    if (!contact) {
      res.status(404).json({
        success: false,
        message: "Contact not found",
      });
      return;
    }

    // Mark as read
    if (contact.status === "pending") {
      contact.status = "read";
      await contact.save();
    }

    res.status(200).json({
      success: true,
      data: contact,
      message: "Contact fetched successfully",
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Error fetching contact",
      error: error instanceof Error ? error.message : "Unknown error",
    });
  }
};

/**
 * UPDATE contact status
 */
export const updateContactStatus = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (!status || !["pending", "read", "responded"].includes(status)) {
      res.status(400).json({
        success: false,
        message: "Valid status required: pending, read, or responded",
      });
      return;
    }

    const contact = await WebContact.findByIdAndUpdate(
      id,
      { status },
      { new: true, runValidators: true }
    );

    if (!contact) {
      res.status(404).json({
        success: false,
        message: "Contact not found",
      });
      return;
    }

    res.status(200).json({
      success: true,
      data: contact,
      message: "Contact status updated successfully",
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Error updating contact",
      error: error instanceof Error ? error.message : "Unknown error",
    });
  }
};

/**
 * DELETE contact
 */
export const deleteContact = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;

    const contact = await WebContact.findByIdAndDelete(id);

    if (!contact) {
      res.status(404).json({
        success: false,
        message: "Contact not found",
      });
      return;
    }

    res.status(200).json({
      success: true,
      data: contact,
      message: "Contact deleted successfully",
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Error deleting contact",
      error: error instanceof Error ? error.message : "Unknown error",
    });
  }
};

/**
 * GET contact statistics
 */
export const getContactStats = async (req: Request, res: Response): Promise<void> => {
  try {
    const stats = await WebContact.aggregate([
      {
        $group: {
          _id: "$status",
          total: { $sum: 1 },
        },
      },
    ]);

    const summary = {
      total: 0,
      pending: 0,
      read: 0,
      responded: 0,
    };

    stats.forEach((stat) => {
      summary.total += stat.total;
      if (stat._id === "pending") summary.pending = stat.total;
      if (stat._id === "read") summary.read = stat.total;
      if (stat._id === "responded") summary.responded = stat.total;
    });

    res.status(200).json({
      success: true,
      data: summary,
      message: "Contact statistics fetched successfully",
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Error fetching statistics",
      error: error instanceof Error ? error.message : "Unknown error",
    });
  }
};
