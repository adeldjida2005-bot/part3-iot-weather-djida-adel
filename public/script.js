const $ = (id) => document.getElementById(id);
const formatDate = (d) => new Date(d).toLocaleString("en-GB", { timeZone: "Africa/Algiers" });

async function api(url, options) {
  const res = await fetch(url, options);
  const data = await res.json();
  if (!res.ok) throw new Error(data.error);
  return data;
}

function fillTable(id, readings, withDelete) {
  const columns = withDelete ? 4 : 3;
  $(id).innerHTML = readings.map((r) => `
    <tr>
      <td>${formatDate(r.timestamp)}</td>
      <td>${r.temperature} °C</td>
      <td>${r.humidity} %</td>
      ${withDelete ? `<td><button class="delete" data-id="${r._id}">Delete</button></td>` : ""}
    </tr>`).join("") || `<tr><td colspan="${columns}">No readings. Click Fetch Now.</td></tr>`;
}

async function refresh() {
  try {
    const [last24, all] = await Promise.all([api("/api/readings/last24"), api("/api/readings")]);
    fillTable("last24", last24, false);
    fillTable("all", all, true);

    if (all.length === 0) {
      $("temperature").textContent = "--";
      $("humidity").textContent = "--";
      $("updated").textContent = "No reading yet";
      return;
    }
    const current = await api("/api/readings/current");
    $("temperature").textContent = `${current.temperature} °C`;
    $("humidity").textContent = `${current.humidity} %`;
    $("updated").textContent = `Last reading: ${formatDate(current.timestamp)}`;
  } catch (err) {
    $("status").textContent = `Could not load data: ${err.message}`;
  }
}

$("fetchBtn").addEventListener("click", async () => {
  $("fetchBtn").disabled = true;
  $("status").textContent = "Fetching...";
  try {
    await api("/api/readings/fetch-now", { method: "POST" });
    $("status").textContent = "New reading stored.";
    await refresh();
  } catch (err) {
    $("status").textContent = `Fetch failed: ${err.message}`;
  }
  $("fetchBtn").disabled = false;
});

$("all").addEventListener("click", async (e) => {
  const { id } = e.target.dataset;
  if (!id) return;
  try {
    await api(`/api/readings/${id}`, { method: "DELETE" });
    await refresh();
  } catch (err) {
    $("status").textContent = `Delete failed: ${err.message}`;
  }
});

refresh();
setInterval(refresh, 60 * 1000);
