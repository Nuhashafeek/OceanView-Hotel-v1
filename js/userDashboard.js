console.log("userDashboard.js loaded!");

/* ---------------- TAB SWITCHING ---------------- */
function showSection(section, event) {
    document.querySelectorAll('.section').forEach(s => s.classList.remove('active'));
    document.getElementById(section).classList.add('active');

    document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
    if (event && event.target) event.target.classList.add('active');

    if (section === "billing") loadUserBilling();
    if (section === "rooms") loadRooms();
    if (section === "myres") loadMyReservations();
}

/* ---------------- LOGOUT ---------------- */
function logout() {
    localStorage.removeItem("user");
    window.location.href = "index.html";
}

/* ---------------- GET USER SAFELY ---------------- */
function getUser() {
    try {
        return JSON.parse(localStorage.getItem("user"));
    } catch (e) {
        return null;
    }
}

/* ---------------- LOAD ROOMS ---------------- */
function loadRooms() {
    fetch("http://localhost:8080/OceanViewWebApp/api/rooms/available")
        .then(res => res.json())
        .then(rooms => {
            const list = document.getElementById("roomsList");
            list.innerHTML = "";

            if (!rooms.length) {
                list.innerHTML = "<p class='empty'>No rooms available.</p>";
                return;
            }

            rooms.forEach(room => {
                const div = document.createElement("div");
                div.classList.add("room-card");
                div.innerHTML = `
                    <h3>Room ${room.roomNumber}</h3>
                    <p><b>Type:</b> ${room.roomType}</p>
                    <p><b>Capacity:</b> ${room.capacity}</p>
                    <p><b>Rate:</b> $${room.ratePerNight}/night</p>
                    <button class="btn" onclick="selectRoom(${room.id})">Select Room</button>
                `;
                list.appendChild(div);
            });
        })
        .catch(() => {
            document.getElementById("roomsList").innerHTML =
                "<p class='empty'>Failed to load rooms.</p>";
        });
}

/* ---------------- SELECT ROOM ---------------- */
function selectRoom(roomId) {
    showSection('reserve', event);
    document.getElementById("resRoomId").value = roomId;
}

/* ---------------- MAKE RESERVATION ---------------- */
function makeReservation() {
    const user = getUser();
    if (!user) { alert("Please log in again."); return; }

    const data = {
        guestId: user.id,
        roomId: Number(document.getElementById("resRoomId").value),
        reservationNumber: "R" + Math.floor(Math.random() * 90000 + 10000),
        checkInDate: document.getElementById("checkIn").value,
        checkOutDate: document.getElementById("checkOut").value,
        status: "PENDING"
    };

    fetch("http://localhost:8080/OceanViewWebApp/api/reservations/add", {
        method: "POST",
        headers: {"Content-Type": "application/json"},
        body: JSON.stringify(data)
    })
        .then(res => {
            if (!res.ok) throw Error();
            alert("Reservation successful!");
            loadMyReservations();
        })
        .catch(() => alert("Reservation failed"));
}

/* ---------------- LOAD MY RESERVATIONS ---------------- */
function loadMyReservations() {
    const user = getUser();
    if (!user) return;

    fetch("http://localhost:8080/OceanViewWebApp/api/reservations")
        .then(res => res.json())
        .then(all => {
            const my = all.filter(r => r.guestId === user.id);
            const container = document.getElementById("myReservations");

            if (!my.length) {
                container.innerHTML = "<p class='empty'>You have no reservations.</p>";
                return;
            }

            container.innerHTML = "";

            my.forEach(r => {
                const div = document.createElement("div");
                div.classList.add("room-card");
                div.innerHTML = `
                    <h3>${r.reservationNumber}</h3>
                    <p><b>Room ID:</b> ${r.roomId}</p>
                    <p><b>Check-in:</b> ${r.checkInDate}</p>
                    <p><b>Check-out:</b> ${r.checkOutDate}</p>
                    <p><b>Status:</b> ${r.status}</p>
                    <button class="btn" onclick="openEdit('${r.reservationNumber}', '${r.checkInDate}', '${r.checkOutDate}')">Edit</button>
                    <button class="btn" style="background:#b65c5c; margin-top:8px;" onclick="cancelReservation('${r.reservationNumber}')">Cancel</button>
                `;
                container.appendChild(div);
            });
        })
        .catch(() => {
            document.getElementById("myReservations").innerHTML =
                "<p class='empty'>Failed to load reservations.</p>";
        });
}

/* ---------------- EDIT RESERVATION ---------------- */
function openEdit(resNumber, checkIn, checkOut) {
    document.getElementById("editModal").style.display = "block";
    document.getElementById("editResNumber").value = resNumber;
    document.getElementById("editCheckIn").value = checkIn;
    document.getElementById("editCheckOut").value = checkOut;
}

function closeEdit() {
    document.getElementById("editModal").style.display = "none";
}

function saveEdit() {
    const resNumber = document.getElementById("editResNumber").value;
    const data = {
        reservationNumber: resNumber,
        checkInDate: document.getElementById("editCheckIn").value,
        checkOutDate: document.getElementById("editCheckOut").value
    };

    fetch("http://localhost:8080/OceanViewWebApp/api/reservations/update", {
        method: "PUT",
        headers: {"Content-Type": "application/json"},
        body: JSON.stringify(data)
    })
        .then(res => {
            if (!res.ok) throw Error();
            alert("Reservation updated!");
            closeEdit();
            loadMyReservations();
        })
        .catch(() => alert("Failed to update reservation."));
}

/* ---------------- CANCEL RESERVATION ---------------- */
function cancelReservation(number) {
    if (!confirm("Are you sure you want to cancel this reservation?")) return;

    fetch(`http://localhost:8080/OceanViewWebApp/api/reservations/cancel/${number}`, {
        method: "PUT"
    })
        .then(res => {
            if (!res.ok) throw Error();
            alert("Reservation cancelled.");
            loadMyReservations();
        })
        .catch(() => alert("Failed to cancel reservation."));
}

/* ---------------- BILLING ---------------- */
function loadUserBilling() {
    const user = getUser();
    if (!user) return;

    fetch("http://localhost:8080/OceanViewWebApp/api/billing/all")
        .then(res => res.json())
        .then(allBills => {
            // filter only this user's reservations
            fetch("http://localhost:8080/OceanViewWebApp/api/reservations")
                .then(res => res.json())
                .then(allRes => {
                    const myResNums = allRes
                        .filter(r => r.guestId === user.id)
                        .map(r => r.reservationNumber);

                    const myBills = allBills.filter(b =>
                        myResNums.includes(b.reservationNumber)
                    );

                    const table = document.getElementById("userBillingTable");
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

                    if (!myBills.length) {
                        table.innerHTML += `
                            <tr><td colspan="8" style="text-align:center; font-style:italic; color:var(--brown);">
                                No bills found. Calculate a bill below.
                            </td></tr>
                        `;
                        return;
                    }

                    myBills.forEach(b => {
                        const roomCharge = parseFloat(b.roomCharge || 0).toFixed(2);
                        const additionalCharges = parseFloat(b.additionalCharges || 0).toFixed(2);
                        const totalAmount = parseFloat(b.totalAmount || 0).toFixed(2);

                        table.innerHTML += `
                            <tr>
                                <td>${b.id}</td>
                                <td>${b.reservationNumber}</td>
                                <td>${b.totalNights}</td>
                                <td>$${roomCharge}</td>
                                <td>$${additionalCharges}</td>
                                <td>$${totalAmount}</td>
                                <td>${b.paymentStatus}</td>
                                <td>
                                    <button class="btn" onclick="printUserBill(${b.id})">Print</button>
                                </td>
                            </tr>
                        `;

                        // Store bills globally for print
                        window.userBills = window.userBills || {};
                        window.userBills[b.id] = b;
                    });
                });
        })
        .catch(() => {
            document.getElementById("userBillingTable").innerHTML =
                "<tr><td colspan='8'>Failed to load bills.</td></tr>";
        });
}

function calculateUserBill() {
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
            const roomCharge = parseFloat(bill.roomCharge || 0).toFixed(2);
            const totalAmount = parseFloat(bill.totalAmount || 0).toFixed(2);
            alert(`Bill calculated!\nNights: ${bill.totalNights}\nRoom Charge: $${roomCharge}\nTotal: $${totalAmount}`);
            document.getElementById("calcResNumber").value = "";
            loadUserBilling();
        })
        .catch(err => alert("Failed to calculate bill: " + err.message));
}

function printUserBill(billId) {
    const bill = window.userBills && window.userBills[billId];
    if (!bill) return;

    const roomCharge = parseFloat(bill.roomCharge || 0).toFixed(2);
    const additionalCharges = parseFloat(bill.additionalCharges || 0).toFixed(2);
    const totalAmount = parseFloat(bill.totalAmount || 0).toFixed(2);

    const printWindow = window.open('', '_blank');
    printWindow.document.write(`
        <html>
        <head>
            <title>Bill - ${bill.reservationNumber}</title>
            <style>
                body { font-family: "Segoe UI", sans-serif; padding: 40px; color: #42392D; }
                h1 { color: #7A5E42; }
                table { width: 100%; border-collapse: collapse; margin-top: 20px; }
                th, td { padding: 10px; border-bottom: 1px solid #d9cbb2; text-align: left; }
                th { background: #F4EED8; color: #7A5E42; }
                .footer { margin-top: 40px; color: #C9A86A; font-size: 13px; }
            </style>
        </head>
        <body>
            <h1>OceanView Resort</h1>
            <p>Invoice for Reservation: <strong>${bill.reservationNumber}</strong></p>
            <table>
                <tr><th>Description</th><th>Amount</th></tr>
                <tr><td>Total Nights</td><td>${bill.totalNights} night(s)</td></tr>
                <tr><td>Room Charge</td><td>$${roomCharge}</td></tr>
                <tr><td>Additional Charges</td><td>$${additionalCharges}</td></tr>
                <tr><td><strong>Total Amount</strong></td><td><strong>$${totalAmount}</strong></td></tr>
                <tr><td>Payment Status</td><td>${bill.paymentStatus}</td></tr>
            </table>
            <div class="footer">Thank you for staying at OceanView Resort.</div>
            <script>window.onload = function() { window.print(); }<\/script>
        </body>
        </html>
    `);
    printWindow.document.close();
}

/* ---------------- PROFILE ---------------- */
function loadProfile() {
    const user = getUser();
    if (!user) return;
    document.getElementById("profileUsername").value = user.username || "";
}

function updateProfile() {
    const user = getUser();
    if (!user) return;

    const newPassword = document.getElementById("profilePassword").value.trim();
    if (!newPassword) {
        alert("Please enter a new password.");
        return;
    }

    fetch(`http://localhost:8080/OceanViewWebApp/api/users/edit/${user.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
            username: user.username,
            passwordHash: newPassword,
            role: user.role
        })
    })
        .then(res => {
            if (!res.ok) throw Error();
            document.getElementById("profileMessage").innerText = "Profile updated successfully!";
        })
        .catch(() => {
            document.getElementById("profileMessage").innerText = "Failed to update profile.";
        });
}

/* ---------------- INIT ---------------- */
document.addEventListener("DOMContentLoaded", () => {
    const user = getUser();
    if (!user) {
        alert("Please log in first.");
        window.location.href = "index.html";
        return;
    }
    loadRooms();
    loadMyReservations();
    loadProfile();
});