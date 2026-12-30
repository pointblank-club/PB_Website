/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextRequest, NextResponse } from "next/server";
import connectDB from "@/lib/db/connection";
import User from "@/lib/db/models/users";
import "dotenv/config";

export async function GET() {
  try {
    await connectDB();
    const users = await User.find({}, { __v: 0, kernelEmail: 0 }).lean();
    return NextResponse.json({ data: users });
  } catch {
    return NextResponse.json(
      { error: "Failed to fetch users" },
      { status: 500 }
    );
  }
}

// Missing fields leave existing kernel settings intact. Empty values clear them.
function kernelFields(input: { kernelName?: string | null; kernelEmail?: string | null }) {
  const fields: { kernelName?: string | null; kernelEmail?: string | null } = {};
  for (const key of ["kernelName", "kernelEmail"] as const) {
    const value = input[key];
    if (value === undefined) continue;
    if (value !== null && typeof value !== "string") continue;
    const trimmed = value?.trim();
    fields[key] = trimmed && trimmed !== "NA" ? trimmed : null;
  }
  return fields;
}

export async function POST(req: NextRequest) {
  const key = req.headers.get("x-api-key");

  // AUTH
  if (!key || key !== process.env.SCRAPE_SECRET) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    await connectDB();
    const body = await req.json();

    console.log("Incoming users:", body.users?.length);

    // ================= BULK UPSERT =================
    if (Array.isArray(body.users)) {
      const results = [];
      const skipped = [];

      for (const m of body.users) {
        if (!m.name || typeof m.name !== "string" || m.name.trim() === "") {
          console.log("❌ Invalid user skipped:", m);
          skipped.push(m);
          continue;
        }

        const cleanName = m.name.trim();

        try {
          const updateQuery: any = {
            $set: {
              name: cleanName,
              ...kernelFields(m),
              ...(m.githubUsername &&
                m.githubUsername !== "NA" && {
                  githubUsername: m.githubUsername,
                }),
              customOrgLinks: Array.isArray(m.customOrgLinks)
                ? m.customOrgLinks
                : [],
            },
          };

          // HANDLE gitlabUsername PROPERLY
          if (m.gitlabUsername && m.gitlabUsername !== "NA") {
            updateQuery.$set.gitlabUsername = m.gitlabUsername;
          } else {
            updateQuery.$unset = { gitlabUsername: "" };
          }

          const doc = await User.findOneAndUpdate(
            { name: cleanName },
            updateQuery,
            {
              upsert: true,
              returnDocument: "after",
            }
          );

          results.push(doc);
        } catch (err) {
          console.error("❌ DB error for user:", m, err);
          skipped.push(m);
        }
      }

      return NextResponse.json({
        message: `Upserted ${results.length} users`,
        skipped: skipped.length,
        data: results,
      });
    }

    // ================= SINGLE USER UPSERT =================

    const { name, githubUsername, gitlabUsername, customOrgLinks } = body;

    if (!name || typeof name !== "string" || name.trim() === "") {
      return NextResponse.json(
        { error: "name is required" },
        { status: 400 }
      );
    }

    const cleanName = name.trim();

    const updateQuery: any = {
      $set: {
        name: cleanName,
        ...kernelFields(body),
        ...(githubUsername &&
          githubUsername !== "NA" && {
            githubUsername,
          }),
        customOrgLinks: Array.isArray(customOrgLinks)
          ? customOrgLinks
          : [],
      },
    };

    if (gitlabUsername && gitlabUsername !== "NA") {
      updateQuery.$set.gitlabUsername = gitlabUsername;
    } else {
      updateQuery.$unset = { gitlabUsername: "" };
    }

    const doc = await User.findOneAndUpdate(
      { name: cleanName },
      updateQuery,
      {
        upsert: true,
        returnDocument: "after",
      }
    );

    return NextResponse.json({
      message: "User upserted",
      data: doc,
    });
  } catch (err: any) {
    console.error("❌ API ERROR:", err);
    return NextResponse.json(
      { error: "Failed to save user" },
      { status: 500 }
    );
  }
}