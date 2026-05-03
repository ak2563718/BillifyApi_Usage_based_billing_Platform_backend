// controllers/dashboard.controller.js
import {User} from "../models/userModel.js";
import {Api} from "../models/apiModel.js";
import { ApiKey } from "../models/apikeyModel.js";
import {Usage} from "../models/usageModel.js";
import {Payment} from "../models/paymentModel.js";
import { Billing } from "../models/billingModel.js";
import mongoose from "mongoose";



export const getOwnerDashboard = async (req, res) => {
  try {
    const userId = new mongoose.Types.ObjectId(req.user.id);

    const ownerUsageMatch = [
      {
        $lookup: {
          from: "apis",
          localField: "apiId",
          foreignField: "_id",
          as: "api"
        }
      },
      { $unwind: "$api" },
      { $match: { "api.ownerId": userId } }
    ];

    const [
      users,
      apis,
      usageStats,
      revenueStats,
      responseStats,
      topApis,
      usageGraph,
      revenueGraph,
      recentActivity,
      apiUsers,
      billingDetails // ✅ NEW
    ] = await Promise.all([

      User.countDocuments({}),

      Api.countDocuments({ ownerId: userId }),

      Usage.aggregate([
        ...ownerUsageMatch,
        {
          $group: {
            _id: null,
            totalRequests: { $sum: 1 }
          }
        }
      ]),

      Payment.aggregate([
        { $match: { userId, status: "success" } },
        {
          $group: {
            _id: null,
            totalRevenue: { $sum: "$amount" }
          }
        }
      ]),

      Usage.aggregate([
        ...ownerUsageMatch,
        {
          $group: {
            _id: null,
            totalResponseTime: { $sum: "$responseTime" }
          }
        }
      ]),

      Usage.aggregate([
        ...ownerUsageMatch,
        {
          $group: {
            _id: "$apiId",
            totalCalls: { $sum: 1 },
            errors: {
              $sum: {
                $cond: [{ $gte: ["$status", 400] }, 1, 0]
              }
            }
          }
        },
        {
          $lookup: {
            from: "apis",
            localField: "_id",
            foreignField: "_id",
            as: "api"
          }
        },
        { $unwind: "$api" },
        {
          $project: {
            _id: 0,
            endpoint: "$api.endpoint",
            totalCalls: 1,
            errors: 1
          }
        },
        { $sort: { totalCalls: -1 } },
        { $limit: 5 }
      ]),

      Usage.aggregate([
        ...ownerUsageMatch,
        {
          $group: {
            _id: {
              $dateToString: {
                format: "%Y-%m-%d",
                date: "$createdAt"
              }
            },
            total: { $sum: 1 }
          }
        },
        { $sort: { _id: 1 } }
      ]),

      Payment.aggregate([
        { $match: { userId, status: "success" } },
        {
          $group: {
            _id: {
              $dateToString: {
                format: "%Y-%m-%d",
                date: "$createdAt"
              }
            },
            total: { $sum: "$amount" }
          }
        },
        { $sort: { _id: 1 } }
      ]),

      Usage.aggregate([
        ...ownerUsageMatch,
        { $sort: { createdAt: -1 } },
        { $limit: 7 },
        {
          $lookup: {
            from: "users",
            localField: "userId",
            foreignField: "_id",
            as: "user"
          }
        },
        { $unwind: "$user" },
        {
          $project: {
            id: "$_id",
            user: "$user.name",
            endpoint: "$api.endpoint",
            method: 1,
            status: 1,
            createdAt: 1,
            cost: { $literal: 1 }
          }
        }
      ]),

      Usage.aggregate([
        ...ownerUsageMatch,
        {
          $group: {
            _id: "$userId",
            totalRequests: { $sum: 1 },
            lastUsed: { $max: "$createdAt" }
          }
        },
        {
          $lookup: {
            from: "users",
            localField: "_id",
            foreignField: "_id",
            as: "user"
          }
        },
        { $unwind: "$user" },
        {
          $project: {
            _id: 0,
            id: "$_id",
            name: "$user.name",
            email: "$user.email",
            totalRequests: 1,
            lastUsed: 1
          }
        },
        { $sort: { totalRequests: -1 } }
      ]),

      // 💰 ✅ BILLING DETAILS (MAIN PART)
      Payment.aggregate([
        {
          $match:{userId}
        },
        {
          $lookup: {
            from: "users",
            localField: "userId",
            foreignField: "_id",
            as: "user"
          }
        },
        { $unwind: "$user" },

        {
          $project: {
            id: "$_id",
            user: "$user.name",
            email: "$user.email",
            amount: "$amount",
            status: "$status",
            createdAt: 1
          }
        },

        { $sort: { createdAt: -1 } },
        { $limit: 10 }
      ])
    ]);

    const totalRequests = usageStats[0]?.totalRequests || 0;
    const totalResponseTime = responseStats[0]?.totalResponseTime || 0;

    res.json({
      stats: {
        users,
        apis,
        totalCalls: totalRequests,
        revenue: revenueStats[0]?.totalRevenue || 0,
        avgresponse:
          totalRequests > 0
            ? Math.floor(totalResponseTime / totalRequests)
            : 0
      },

      graphs: {
        usage: usageGraph.map(i => ({ date: i._id, total: i.total })),
        revenue: revenueGraph.map(i => ({ date: i._id, total: i.total }))
      },

      topApis,
      recentActivity,
      apiUsers,

      billingDetails // ✅ NOW YOUR FRONTEND WILL WORK
    });

  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};


export const getUserDashboard = async (req, res) => {
  try {
    if (!req.user?.id) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    const userId = new mongoose.Types.ObjectId(req.user.id);

    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

    const [
      apikeys,
      usageStats,
      revenueStats,
      topApis,
      usageGraph,
      revenueGraph,
      currentUsage,
      invoices,
      latestPayment // ✅ NEW
    ] = await Promise.all([

      ApiKey.findOne({ userId }),

      Usage.aggregate([
        { $match: { userId } },
        {
          $group: {
            _id: null,
            totalCalls: { $sum: 1 }
          }
        }
      ]),

      Payment.aggregate([
        { $match: { userId, status: "success" } },
        {
          $group: {
            _id: null,
            totalBill: { $sum: "$amount" }
          }
        }
      ]),

      Usage.aggregate([
        { $match: { userId } },
        {
          $group: {
            _id: "$apiId",
            totalCalls: { $sum: 1 }
          }
        },
        {
          $lookup: {
            from: "apis",
            localField: "_id",
            foreignField: "_id",
            as: "api"
          }
        },
        { $unwind: { path: "$api", preserveNullAndEmptyArrays: true } },
        {
          $project: {
            _id: 0,
            apiName: "$api.name",
            totalCalls: 1
          }
        },
        { $sort: { totalCalls: -1 } },
        { $limit: 5 }
      ]),

      Usage.aggregate([
        { $match: { userId } },
        {
          $group: {
            _id: {
              $dateToString: {
                format: "%Y-%m-%d",
                date: "$createdAt",
                timezone: "Asia/Kolkata"
              }
            },
            total: { $sum: 1 }
          }
        },
        { $sort: { _id: 1 } }
      ]),

      Payment.aggregate([
        { $match: { userId, status: "success" } },
        {
          $group: {
            _id: {
              $dateToString: {
                format: "%Y-%m-%d",
                date: "$createdAt",
                timezone: "Asia/Kolkata"
              }
            },
            total: { $sum: "$amount" }
          }
        },
        { $sort: { _id: 1 } }
      ]),

      Usage.aggregate([
        {
          $match: {
            userId,
            createdAt: { $gte: startOfMonth }
          }
        },
        {
          $group: {
            _id: null,
            totalRequests: { $sum: 1 }
          }
        }
      ]),

      // ✅ CLEAN INVOICES (NO billingId/userId)
      Payment.aggregate([
        { $match: { userId, status: "success" } },
        {
          $project: {
            _id: 0,
            id: "$_id",
            amount: 1,
            status: 1,
            date: "$createdAt",
            period: {
              $dateToString: {
                format: "%b %Y",
                date: "$createdAt",
                timezone: "Asia/Kolkata"
              }
            }
          }
        },
        { $sort: { date: -1 } },
        { $limit: 10 }
      ]),

      // ✅ GET ONE PAYMENT FOR billingId
      Payment.findOne({ userId }).sort({ createdAt: -1 })
    ]);

    // ✅ SAFE EXTRACTION
    const key = apikeys?.key || null;
    const totalCalls = usageStats?.[0]?.totalCalls || 0;
    const totalBill = revenueStats?.[0]?.totalBill || 0;
    const currentRequests = currentUsage?.[0]?.totalRequests || 0;

    const currentAmount = Number(((currentRequests / 1000) * 50).toFixed(2));

    res.status(200).json({
      success: true,

      stats: {
        totalCalls,
        totalBill
      },

      apiKey: key,

      graphs: {
        usage: usageGraph.map(i => ({
          date: i._id,
          total: i.total
        })),
        spending: revenueGraph.map(i => ({
          date: i._id,
          total: i.total
        }))
      },

      topApis,

      // ✅ UPDATED BILLING OBJECT
      billing: {
        billingId: latestPayment?._id || null, // 🔥 HERE
        userId: req.user.id,                  // 🔥 HERE

        current: {
          totalRequests: currentRequests,
          amount: currentAmount,
          ratePer1000: 50,
          period: `${startOfMonth.toLocaleString("default", {
            month: "short"
          })} ${startOfMonth.getFullYear()}`
        },

        invoices
      }
    });

  } catch (err) {
    console.error("Dashboard Error:", err);
    res.status(500).json({
      success: false,
      message: err.message || "Server Error"
    });
  }
};

export const getAdminDashboard = async (req, res) => {
  try {
    const [
      users,
      apis,
      usageStats,
      revenueStats,
      topApis,
      usageGraph,
      revenueGraph,
      topUsers,

      // distributions
      apiDistribution,
      userDistribution,
      revenueDistribution,

      // billing
      invoices,

      // 🔥 NEW: full user management
      usersData

    ] = await Promise.all([

      // 👤 total users
      User.countDocuments(),

      // 🔌 total APIs
      Api.countDocuments(),

      // 📊 total calls
      Usage.aggregate([
        {
          $group: {
            _id: null,
            totalCalls: { $sum: 1 }
          }
        }
      ]),

      // 💰 revenue
      Payment.aggregate([
        { $match: { status: "success" } },
        {
          $group: {
            _id: null,
            totalRevenue: { $sum: "$amount" }
          }
        }
      ]),

      // 🔥 top APIs
      Usage.aggregate([
        {
          $group: {
            _id: "$apiId",
            totalCalls: { $sum: 1 }
          }
        },
        { $sort: { totalCalls: -1 } },
        { $limit: 5 },
        {
          $lookup: {
            from: "apis",
            localField: "_id",
            foreignField: "_id",
            as: "api"
          }
        },
        { $unwind: "$api" },
        {
          $project: {
            apiName: "$api.name",
            totalCalls: 1
          }
        }
      ]),

      // 📈 usage graph
      Usage.aggregate([
        {
          $group: {
            _id: {
              $dateToString: {
                format: "%Y-%m-%d",
                date: "$createdAt"
              }
            },
            total: { $sum: 1 }
          }
        },
        { $sort: { _id: 1 } }
      ]),

      // 💵 revenue graph
      Payment.aggregate([
        { $match: { status: "success" } },
        {
          $group: {
            _id: {
              $dateToString: {
                format: "%Y-%m-%d",
                date: "$createdAt"
              }
            },
            total: { $sum: "$amount" }
          }
        },
        { $sort: { _id: 1 } }
      ]),

      // 👑 top users
      Usage.aggregate([
        {
          $group: {
            _id: "$userId",
            totalCalls: { $sum: 1 }
          }
        },
        { $sort: { totalCalls: -1 } },
        { $limit: 5 },
        {
          $lookup: {
            from: "users",
            localField: "_id",
            foreignField: "_id",
            as: "user"
          }
        },
        { $unwind: "$user" },
        {
          $project: {
            name: "$user.name",
            totalCalls: 1
          }
        }
      ]),

      // 🔥 PIE: API distribution
      Usage.aggregate([
        { $group: { _id: "$apiId", value: { $sum: 1 } } },
        { $sort: { value: -1 } },
        { $limit: 5 },
        {
          $lookup: {
            from: "apis",
            localField: "_id",
            foreignField: "_id",
            as: "api"
          }
        },
        { $unwind: "$api" },
        { $project: { name: "$api.name", value: 1 } }
      ]),

      // 🔥 PIE: user distribution
      Usage.aggregate([
        { $group: { _id: "$userId", value: { $sum: 1 } } },
        { $sort: { value: -1 } },
        { $limit: 5 },
        {
          $lookup: {
            from: "users",
            localField: "_id",
            foreignField: "_id",
            as: "user"
          }
        },
        { $unwind: "$user" },
        { $project: { name: "$user.name", value: 1 } }
      ]),

      // 🔥 PIE: revenue distribution
      Payment.aggregate([
        { $match: { status: "success" } },
        { $group: { _id: "$apiId", value: { $sum: "$amount" } } },
        { $sort: { value: -1 } },
        { $limit: 5 },
        {
          $lookup: {
            from: "apis",
            localField: "_id",
            foreignField: "_id",
            as: "api"
          }
        },
        { $unwind: "$api" },
        { $project: { name: "$api.name", value: 1 } }
      ]),

      // 📄 invoices (monthly)
      Payment.aggregate([
        { $match: { status: "success" } },
        {
          $group: {
            _id: {
              year: { $year: "$createdAt" },
              month: { $month: "$createdAt" }
            },
            amount: { $sum: "$amount" },
            calls: { $sum: "$calls" }
          }
        },
        {
          $project: {
            id: {
              $concat: [
                "INV-",
                { $toString: "$_id.year" },
                "-",
                { $toString: "$_id.month" }
              ]
            },
            amount: 1,
            calls: 1,
            date: "$_id",
            status: "paid",
            period: "Monthly"
          }
        },
        { $sort: { "_id.year": -1, "_id.month": -1 } },
        { $limit: 6 }
      ]),

      // 🔥 NEW: full user management
      Usage.aggregate([
        {
          $group: {
            _id: "$userId",
            apiCalls: { $sum: 1 }
          }
        },
        {
          $lookup: {
            from: "users",
            localField: "_id",
            foreignField: "_id",
            as: "user"
          }
        },
        { $unwind: "$user" },
        {
          $project: {
            name: "$user.name",
            email: "$user.email",
            plan: "$user.plan",
            joined: "$user.createdAt",
            status: "$user.status",
            apiCalls: 1,
            cost: {
              $round: [{ $multiply: ["$apiCalls", 0.05] }, 2]
            }
          }
        },
        { $sort: { apiCalls: -1 } },
        { $limit: 20 }
      ])
    ]);

    // 📊 format graphs
    const formattedUsageGraph = usageGraph.map(item => ({
      date: item._id,
      total: item.total
    }));

    const formattedRevenueGraph = revenueGraph.map(item => ({
      date: item._id,
      total: item.total
    }));

    // 💰 billing overview
    const billingOverview = {
      currentBalance: revenueStats[0]?.totalRevenue || 0,
      nextBillingDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      paymentMethod: "**** 4242",
      totalSpent: revenueStats[0]?.totalRevenue || 0
    };

    res.json({
      stats: {
        users,
        apis,
        totalCalls: usageStats[0]?.totalCalls || 0,
        revenue: revenueStats[0]?.totalRevenue || 0
      },

      graphs: {
        usage: formattedUsageGraph,
        revenue: formattedRevenueGraph
      },

      topApis,
      topUsers,

      distributions: {
        apis: apiDistribution,
        users: userDistribution,
        revenue: revenueDistribution
      },

      billing: {
        overview: billingOverview,
        invoices
      },

      // 🔥 NEW USER MANAGEMENT
      users: usersData
    });

  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};