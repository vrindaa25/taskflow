// server/scripts/smokeTest.js
// ESM-compatible smoke test script for TaskFlow API

const BASE_URL = process.env.API_URL || 'http://localhost:5001/api/v1';

async function main() {
  let createdId = null;

  try {
    // 1. GET /health
    const healthRes = await fetch(`${BASE_URL}/health`);
    if (!healthRes.ok) {
      throw new Error(`GET /health failed with ${healthRes.status}`);
    }
    const healthJson = await healthRes.json();
    if (healthJson.status !== 'ok') {
      throw new Error(`Health check failed: ${healthJson.status}`);
    }

    // 2. GET /tasks/stats (before)
    const statsBeforeRes = await fetch(`${BASE_URL}/tasks/stats`);
    if (!statsBeforeRes.ok) {
      throw new Error(`GET /tasks/stats failed with ${statsBeforeRes.status}`);
    }
    const statsBefore = await statsBeforeRes.json();

    // 3. POST /tasks
    const uniqueTitle = `Task ${Date.now()}`;
    const dueDate = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days in future
    const payload = {
      title: uniqueTitle,
      description: "smoke test task",
      status: "pending",
      priority: "medium",
      dueDate: dueDate.toISOString(),
      assignee: { name: "Test User", email: "test@example.com" },
      tags: ["test"],
    };

    const createRes = await fetch(`${BASE_URL}/tasks`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (!createRes.ok) {
      throw new Error(`POST /tasks failed with ${createRes.status}`);
    }
    const createdTask = await createRes.json();
    createdId = createdTask.data._id;

    // 4. Verify creation via GET /tasks?search=
    const searchRes = await fetch(`${BASE_URL}/tasks?search=${encodeURIComponent(uniqueTitle)}`);
    if (!searchRes.ok) {
      throw new Error(`GET /tasks?search=... failed with ${searchRes.status}`);
    }
    const searchResult = await searchRes.json();
    const foundTask = searchResult.data.find(t => t.title === uniqueTitle);
    if (!foundTask) {
      throw new Error('Created task not found via search after POST');
    }
    if (foundTask._id !== createdId) {
      throw new Error('Search result _id does not match created task _id');
    }

    // 5. GET /tasks (list) - pagination safe
    const listRes = await fetch(`${BASE_URL}/tasks?limit=50`);
    if (!listRes.ok) {
      throw new Error(`GET /tasks failed with ${listRes.status}`);
    }
    const listData = await listRes.json();
    const listedTask = listData.data.find(t => t.title === uniqueTitle);
    if (!listedTask) {
      throw new Error('Created task not found in list');
    }

    // 6. GET /tasks/stats (after)
    const statsAfterRes = await fetch(`${BASE_URL}/tasks/stats`);
    if (!statsAfterRes.ok) {
      throw new Error(`GET /tasks/stats after failed with ${statsAfterRes.status}`);
    }
    const statsAfter = await statsAfterRes.json();
    if (statsAfter.data.total !== statsBefore.data.total + 1) {
      throw new Error(`Total tasks after (${statsAfter.data.total}) != before (${statsBefore.data.total}) + 1`);
    }

    // 7. PATCH /tasks/:id
    const patchPayload = { status: "completed" };
    const patchRes = await fetch(`${BASE_URL}/tasks/${createdId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patchPayload),
    });
    if (!patchRes.ok) {
      throw new Error(`PATCH /tasks/${createdId} failed with ${patchRes.status}`);
    }
    const updatedTask = await patchRes.json();
    if (updatedTask.data.status !== "completed") {
      throw new Error('Patch did not set status to completed');
    }

    // 8. GET /tasks/:invalidId (malformed ObjectId)
    const invalidId = "123";
    const invalidRes = await fetch(`${BASE_URL}/tasks/${invalidId}`);
    if (invalidRes.status !== 400) {
      throw new Error(`Expected 400 for invalid ID ${invalidId}, got ${invalidRes.status}`);
    }

    // 9. DELETE /tasks/:id
    const deleteRes = await fetch(`${BASE_URL}/tasks/${createdId}`, {
      method: "DELETE",
    });
    if (deleteRes.status !== 200) {
      throw new Error(`DELETE /tasks/${createdId} failed with ${deleteRes.status}`);
    }

    createdId = null;

    createdId = null;

    // 10. Verify deletion
    const finalListRes = await fetch(`${BASE_URL}/tasks?search=${encodeURIComponent(uniqueTitle)}`);
    if (!finalListRes.ok) {
      throw new Error(`GET /tasks?search=... after delete failed with ${finalListRes.status}`);
    }
    const finalSearch = await finalListRes.json();
    const finalFound = finalSearch.data.find(t => t.title === uniqueTitle);
    if (finalFound) {
      throw new Error('Test task still present after DELETE');
    }

    console.log("✓ All smoke tests passed");
  } catch (err) {
    console.error("✗ Smoke test failed:", err.message);
    process.exitCode = 1;
  } finally {
    // Ensure the test task is deleted even if earlier steps threw
    if (createdId) {
      try {
        await fetch(`${BASE_URL}/tasks/${createdId}`, { method: "DELETE" });
        console.log("🗑️ Cleanup DELETE executed");
      } catch (cleanupErr) {
        console.warn("Cleanup DELETE error:", cleanupErr.message);
      }
    }
  }
}

main();