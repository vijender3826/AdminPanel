import { Request, Response, NextFunction } from "express";
import { CampaignAssignment } from "../../modals/campaignAssignment.model";
import { Campaign } from "../../modals/campaign.model";
import Wallet from "../../modals/wallet.model";
import Influencer from "../../modals/influencer.model";
import Videographer from "../../modals/videographer.model";
import { ICampaignAssignment } from "../../modals/campaignAssignment.model";


// Acceptor approval endpoint
export const acceptorApprove = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { assignmentId } = req.params;
    // Optionally, check if the user is the acceptor here
    const assignment = await CampaignAssignment.findById(assignmentId);
    if (!assignment) {
      console.error(`[ACCEPTOR APPROVE] Assignment not found: ${assignmentId}`);
      return res.status(404).json({ message: "Assignment not found" });
    }
    assignment.acceptorApproval = "approved";
    assignment.status = "delivered"; // Mark as delivered when acceptor approves
    await assignment.save();
    // console.log(`[ACCEPTOR APPROVE] Acceptor approved for assignment ${assignmentId}`);

    // Check if both approvals are approved and credit wallet if needed
    if (assignment.acceptorApproval === "approved" && assignment.creatorApproval === "approved") {
      try {
        // console.log(`[ACCEPTOR APPROVE] Both approvals are approved for assignment ${assignmentId}. Crediting wallet...`);
        await creditAcceptorWallet(assignment);
        // console.log(`[ACCEPTOR APPROVE] Wallet credited for assignment ${assignmentId}`);
      } catch (err) {
        let errorMsg = "Unknown error";
        if (err instanceof Error) errorMsg = err.message;
        console.error(`[ACCEPTOR APPROVE] Wallet credit failed for assignment ${assignmentId}: ${errorMsg}`);
        return res.status(500).json({ message: "Approval succeeded but wallet credit failed", error: errorMsg });
      }
    }

    return res.status(200).json({ message: "Acceptor approved", assignment });
  } catch (err) {
    console.error(`[ACCEPTOR APPROVE] Exception:`, err);
    next(err);
  }
};

// Helper to credit wallet
import { IWallet } from "../../modals/wallet.model";
async function creditAcceptorWallet(assignment: ICampaignAssignment): Promise<{ wallet: IWallet; amount: number }> {

  // Find campaign for perAcceptorAmount
  const campaign = await Campaign.findById(assignment.campaign);
  if (!campaign) throw new Error("Campaign not found");
  const amount = campaign.perAcceptorAmount || (campaign.budget / campaign.maxAcceptors) || 0;
  if (!amount || amount <= 0) throw new Error("No payout amount set");

  // Try to use acceptorId as userId, but if not found, try to resolve from role model
  let userId = assignment.acceptorId;
  let wallet = await Wallet.findOne({ userId });
  if (!wallet) {
    // Try to resolve userId from role-specific model if wallet not found
    let resolved = false;
    if (assignment.acceptorRole === "influencer") {
      const influencer = await Influencer.findById(userId);
      if (influencer && influencer.userId) {
        userId = new (require('mongoose')).Types.ObjectId(influencer.userId);
        wallet = await Wallet.findOne({ userId });
        resolved = true;
        // console.log(`[WALLET] acceptorId is influencerId. Resolved userId: ${userId}`);
      }
    } else if (assignment.acceptorRole === "videographer") {
      const videographer = await Videographer.findById(userId);
      if (videographer && videographer.userId) {
        userId = new (require('mongoose')).Types.ObjectId(videographer.userId);
        wallet = await Wallet.findOne({ userId });
        resolved = true;
        // console.log(`[WALLET] acceptorId is videographerId. Resolved userId: ${userId}`);
      }
    }
    if (!wallet) {
      // console.log(`[WALLET] No wallet found for user ${userId}, creating new wallet...`);
      wallet = await Wallet.create({ userId, balance: 0, coins: 0, transactions: [] });
    }
    if (!resolved) {
      // console.log(`[WALLET] acceptorId used as userId: ${userId}`);
    }
  } else {
    // console.log(`[WALLET] Found wallet for user ${userId}`);
  }
  const oldBalance = wallet.balance || 0;
  wallet.balance = oldBalance + amount;
  wallet.transactions.push({
    type: "credit",
    source: "campaign_assignment",
    amount,
    currency: "INR",
    meta: { assignmentId: assignment._id, campaignId: assignment.campaign },
    createdAt: new Date(),
  });
  await wallet.save();
  // console.log(`[WALLET] Credited amount: ${amount} to user: ${userId}. Old balance: ${oldBalance}, New balance: ${wallet.balance}. Assignment: ${assignment._id}`);

  // Mark assignment as paid
  assignment.status = "paid";
  await assignment.save();

  // Set campaign status to completed if all assignments for this campaign are paid
  const CampaignAssignmentModel = CampaignAssignment as any;
  const unpaidAssignments = await CampaignAssignmentModel.countDocuments({ campaign: assignment.campaign, status: { $ne: "paid" } });
  if (unpaidAssignments === 0) {
    await Campaign.findByIdAndUpdate(assignment.campaign, { status: "completed" });
    // console.log(`[WALLET] All assignments paid for campaign ${assignment.campaign}. Campaign marked as completed.`);
  }
  return { wallet, amount };
}

// Creator approval endpoint
export const creatorApprove = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { assignmentId } = req.params;
    // Optionally, check if the user is the creator here
    const assignment = await CampaignAssignment.findById(assignmentId);
    if (!assignment) {
      console.error(`[CREATOR APPROVE] Assignment not found: ${assignmentId}`);
      return res.status(404).json({ message: "Assignment not found" });
    }
    assignment.creatorApproval = "approved";
    assignment.status = "content_approved"; // Mark as approved when creator approves
    await assignment.save();
    // console.log(`[CREATOR APPROVE] Creator approved for assignment ${assignmentId}`);

    // Check if both approvals are approved and credit wallet if needed
    if (assignment.acceptorApproval === "approved" && assignment.creatorApproval === "approved") {
      try {
        // console.log(`[CREATOR APPROVE] Both approvals are approved for assignment ${assignmentId}. Crediting wallet...`);
        await creditAcceptorWallet(assignment);
        // console.log(`[CREATOR APPROVE] Wallet credited for assignment ${assignmentId}`);
      } catch (err) {
        let errorMsg = "Unknown error";
        if (err instanceof Error) errorMsg = err.message;
        console.error(`[CREATOR APPROVE] Wallet credit failed for assignment ${assignmentId}: ${errorMsg}`);
        return res.status(500).json({ message: "Approval succeeded but wallet credit failed", error: errorMsg });
      }
    }

    return res.status(200).json({ message: "Creator approved", assignment });
  } catch (err) {
    console.error(`[CREATOR APPROVE] Exception:`, err);
    next(err);
  }
};
