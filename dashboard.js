console.log("Dashboard JS Loaded");

/* ============================================================
   SECTION SWITCHING
=============================================================== */
function openSection(id) {
    document.querySelectorAll('.section').forEach(s => s.classList.remove('active'));
    document.getElementById(id).classList.add('active');

    if (id === "rooms") loadRooms();
    if (id === "reservations") loadReservations();
    if (id === "billing") loadBilling();
    if (id === "users") loadUsers();
    if (id === "logs") loadLogs();
}

/* ============================================================
   1. ROOMS
=============================================================== */
function loadRooms() {
    fetch("http://localhost:8080/OceanViewWebApp/api/rooms")
        .then(res => res.json())
        .then(rooms => {
            const table = document.getElementById("roomTable");
            table.innerHTML = `
                <tr>
                    <th>ID</th>
                    <th>Room Number</th>
                    <th>Type</th>
                    <th>Rate</th>
                    <th>Capacity</th>
                    <th>Available</th>
                    <th>Action</th>
                </tr>
            `;
            rooms.forEach(r => {
                table.innerHTML += `
                    <tr>
                        <td>${r.id}</td>
                        <td>${r.roomNumber}</td>
                        <td>${r.roomType}</td>
                        <td>${r.ratePerNight}</td>
                        <td>${r.capacity}</td>
                        <td>${r.available ? "YES" : "NO"}</td>
                        <td>
                            <button class="btn" onclick="toggleRoomAvailability(${r.id}, ${!r.available})">
                                ${r.available ? "Disable" : "Enable"}
                            </button>
                        </td>
                    </tr>
                `;
            });
        })
        .catch(() => alert("Failed to load rooms"));
}

function addRoom() {
    const roomNumber = document.getElementById("roomNum").value.trim();
    const roomType = document.getElementById("roomType").value.trim();
    const ratePerNight = parseFloat(document.getElementById("roomRate").value);
    const capacity = parseInt(document.getElementById("roomCap").value);

    if (!roomNumber || !roomType || isNaN(ratePerNight) || isNaN(capacity)) {
        alert("Please fill in all fields correctly.");
        return;
    }

    const room = {
        roomNumber: roomNumber,
        roomType: roomType,
        ratePerNight: ratePerNight,
        capacity: capacity,
        available: true
    };

    fetch("http://localhost:8080/OceanViewWebApp/api/rooms/add", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(room)
    })
        .then(res => {
            if (!res.ok) throw Error();
            alert("Room added successfully!");
            document.getElementById("roomNum").value = "";
            document.getElementById("roomType").value = "";
            document.getElementById("roomRate").value = "";
            document.getElementById("roomCap").value = "";
            loadRooms();
        })
        .catch(() => alert("Failed to add room."));
}

function toggleRoomAvailability(id, newState) {
    fetch(`http://localhost:8080/OceanViewWebApp/api/rooms/availability/${id}/${newState}`, {
        method: "PUT"
    })
        .then(res => {
            if (!res.ok) throw Error();
            loadRooms();
        })
        .catch(() => alert("Failed to update availability"));
}

/* ============================================================
   2. RESERVATIONS
=============================================================== */
function loadReservations() {
    fetch("http://localhost:8080/OceanViewWebApp/api/reservations")
        .then(res => res.json())
        .then(list => {
            const table = document.getElementById("reservationTable");
            table.innerHTML = `
                <tr>
                    <th>Reservation #</th>
                    <th>Guest</th>
                    <th>Room</th>
                    <th>Check-in</th>
                    <th>Check-out</th>
                    <th>Status</th>
                    <th>Action</th>
                </tr>
            `;
            list.forEach(r => {
                table.innerHTML += `
                    <tr>
                        <td>${r.reservationNumber}</td>
                        <td>${r.guestId}</td>
                        <td>${r.roomId}</td>
                        <td>${r.checkInDate}</td>
                        <td>${r.checkOutDate}</td>
                        <td>${r.status}</td>
                        <td>
                            <button class="btn" onclick="cancelReservation('${r.reservationNumber}')">Cancel</button>
                            <button class="btn" onclick="confirmReservation('${r.reservationNumber}')">Confirm</button>
                        </td>
                    </tr>
                `;
            });
        })
        .catch(() => alert("Failed to load reservations"));
}

function cancelReservation(num) {
    fetch(`http://localhost:8080/OceanViewWebApp/api/reservations/cancel/${num}`, { method: "PUT" })
        .then(res => {
            if (!res.ok) throw Error();
            alert("Reservation cancelled");
            loadReservations();
        })
        .catch(() => alert("Failed to cancel"));
}

function confirmReservation(num) {
    fetch(`http://localhost:8080/OceanViewWebApp/api/reservations/status/${num}/CONFIRMED`, { method: "PUT" })
        .then(res => {
            if (!res.ok) throw Error();
            alert("Reservation confirmed");
            loadReservations();
        })
        .catch(() => alert("Failed to confirm reservation"));
}

/* ============================================================
   3. BILLING
=============================================================== */
function loadBilling() {
    fetch("http://localhost:8080/OceanViewWebApp/api/billing/all")
        .then(res => res.json())
        .then(bills => {
            const table = document.getElementById("billingTable");
            table.innerHTML = `
                <tr>
                    <th>ID</th>
                    <th>Reservation #</th>
                    <th>Total Nights</th>
                    <th>Room Charge</th>
                    <th>Additional</th>
                    <th>Total Amount</th>
                    <th>Status</th>
                    <th>Action</th>
                </tr>
            `;
            bills.forEach(b => {
                table.innerHTML += `
                    <tr>
                        <td>${b.id}</td>
                        <td>${b.reservationNumber}</td>
                        <td>${b.totalNights}</td>
                        <td>$${b.roomCharge.toFixed(2)}</td>
                        <td>$${b.additionalCharges.toFixed(2)}</td>
                        <td>$${b.totalAmount.toFixed(2)}</td>
                        <td>${b.paymentStatus}</td>
                        <td>
                            <button class="btn" onclick="markAsPaid('${b.reservationNumber}')">Mark Paid</button>
                            <button class="btn" onclick="printBill(${JSON.stringify(b).replace(/"/g, '&quot;')})">Print</button>
                        </td>
                    </tr>
                `;
            });
        })
        .catch(() => alert("Failed to load billing"));
}

function calculateBill() {
    const resNumber = document.getElementById("calcResNumber").value.trim();
    if (!resNumber) {
        alert("Please enter a reservation number.");
        return;
    }

    fetch(`http://localhost:8080/OceanViewWebApp/api/billing/calculate/${resNumber}`, {
        method: "POST"
    })
        .then(res => {
            if (!res.ok) return res.text().then(t => { throw new Error(t); });
            return res.json();
        })
        .then(bill => {
            alert(`Bill calculated!\nNights: ${bill.totalNights}\nRoom Charge: $${bill.roomCharge.toFixed(2)}\nTotal: $${bill.totalAmount.toFixed(2)}`);
            document.getElementById("calcResNumber").value = "";
            loadBilling();
        })
        .catch(err => alert("Failed to calculate bill: " + err.message));
}

function markAsPaid(resNumber) {
    fetch(`http://localhost:8080/OceanViewWebApp/api/billing/pay/${resNumber}`, {
        method: "PUT"
    })
        .then(res => {
            if (!res.ok) throw Error();
            alert("Marked as PAID!");
            loadBilling();
        })
        .catch(() => alert("Failed to update payment status"));
}

function showBill(bill) {
    const roomCharge = parseFloat(bill.roomCharge || 0).toFixed(2);
    const additionalCharges = parseFloat(bill.additionalCharges || 0).toFixed(2);
    const totalAmount = parseFloat(bill.totalAmount || 0).toFixed(2);

    document.getElementById("billOutput").innerHTML = `
        <div class="card">
            <h3>Bill for ${bill.reservationNumber}</h3>
            <p><b>Total Nights:</b> ${bill.totalNights}</p>
            <p><b>Room Charge:</b> $${roomCharge}</p>
            <p><b>Additional Charges:</b> $${additionalCharges}</p>
            <p><b>Total Amount:</b> $${totalAmount}</p>
            <p><b>Status:</b> ${bill.paymentStatus}</p>
            <button class="btn-print" onclick='printBill(${JSON.stringify(bill).replace(/"/g, "&quot;")})'>
                Print / Save as PDF
            </button>
        </div>
    `;
}

function printBill(bill) {
    const printWindow = window.open('', '_blank');
    printWindow.document.write(`
        <html>
        <head>
            <title>Bill - ${bill.reservationNumber}</title>
            <style>
                body { font-family: "Segoe UI", sans-serif; padding: 40px; color: #5C4D42; }
                h1 { color: #8A6B54; }
                table { width: 100%; border-collapse: collapse; margin-top: 20px; }
                th, td { padding: 10px; border-bottom: 1px solid #E0D8CE; text-align: left; }
                th { background: #F1E8DD; color: #6F5B4A; }
                .total { font-size: 18px; font-weight: bold; color: #7A604D; margin-top: 20px; }
                .footer { margin-top: 40px; color: #A0795E; font-size: 13px; }
            </style>
        </head>
        <body>
            <h1>OceanView Hotel</h1>
            <p>Invoice for Reservation: <strong>${bill.reservationNumber}</strong></p>
            <table>
                <tr><th>Description</th><th>Amount</th></tr>
                <tr><td>Total Nights</td><td>${bill.totalNights} night(s)</td></tr>
                <tr><td>Room Charge</td><td>$${bill.roomCharge.toFixed(2)}</td></tr>
                <tr><td>Additional Charges</td><td>$${bill.additionalCharges.toFixed(2)}</td></tr>
                <tr><td><strong>Total Amount</strong></td><td><strong>$${bill.totalAmount.toFixed(2)}</strong></td></tr>
                <tr><td>Payment Status</td><td>${bill.paymentStatus}</td></tr>
            </table>
            <div class="footer">Thank you for staying at OceanView Hotel.</div>
            <script>window.onload = function() { window.print(); }<\/script>
        </body>
        </html>
    `);
    printWindow.document.close();
}
/* ============================================================
   4. USERS
=============================================================== */
function loadUsers() {
    fetch("http://localhost:8080/OceanViewWebApp/api/users")
        .then(res => res.json())
        .then(users => {
            const table = document.getElementById("userTable");
            table.innerHTML = `
                <tr>
                    <th>ID</th>
                    <th>Username</th>
                    <th>Role</th>
                    <th>Action</th>
                </tr>
            `;
            users.forEach(u => {
                table.innerHTML += `
                    <tr>
                        <td>${u.id}</td>
                        <td>${u.username}</td>
                        <td>${u.role}</td>
                        <td>
                            <button class="btn" onclick="openEditModal(${u.id}, '${u.username}', '${u.role}')">
                                Edit
                            </button>
                        </td>
                    </tr>
                `;
            });
        })
        .catch(() => alert("Failed to load users"));
}

function createUser() {
    const data = {
        username: document.getElementById("newUser").value,
        passwordHash: document.getElementById("newPass").value,
        role: document.getElementById("newRole").value
    };

    fetch("http://localhost:8080/OceanViewWebApp/api/users/add", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data)
    })
        .then(res => {
            if (!res.ok) throw Error();
            alert("User created!");
            document.getElementById("newUser").value = "";
            document.getElementById("newPass").value = "";
            document.getElementById("newRole").value = "";
            loadUsers();
        })
        .catch(() => alert("Failed to create user"));
}

function openEditModal(id, username, role) {
    document.getElementById("editUserId").value = id;
    document.getElementById("editUsername").value = username;
    document.getElementById("editPassword").value = "";
    document.getElementById("editRole").value = role;
    document.getElementById("editUserModal").classList.add("active");
}

function closeEditModal() {
    document.getElementById("editUserModal").classList.remove("active");
}

function saveEditUser() {
    const id = document.getElementById("editUserId").value;
    const username = document.getElementById("editUsername").value.trim();
    const passwordHash = document.getElementById("editPassword").value.trim();
    const role = document.getElementById("editRole").value.trim();

    if (!username || !passwordHash || !role) {
        alert("Please fill in all fields.");
        return;
    }

    const data = { username, passwordHash, role };

    fetch(`http://localhost:8080/OceanViewWebApp/api/users/edit/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data)
    })
        .then(res => {
            if (!res.ok) throw Error();
            alert("User updated successfully!");
            closeEditModal();
            loadUsers();
        })
        .catch(() => alert("Failed to update user"));
}

/* ============================================================
   5. LOGS
=============================================================== */
function loadLogs() {
    document.getElementById("logOutput").innerHTML =
        "<p style='color:#6F5B4A'>System logs will appear here (backend not implemented yet)</p>";
}