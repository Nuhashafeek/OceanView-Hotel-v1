function makeReservation() {

    const user = JSON.parse(localStorage.getItem("user"));

    if (!user) {
        alert("Please login again.");
        return;
    }

    const data = {
        reservationNumber: "R" + Date.now(),
        guestId: user.id,
        roomId: parseInt(document.getElementById("resRoomId").value),
        checkInDate: document.getElementById("checkIn").value,
        checkOutDate: document.getElementById("checkOut").value,
        status: "ACTIVE"
    };

    fetch("http://localhost:8080/OceanViewWebApp/api/reservations/add", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data)
    })
    .then(response => response.json())
    .then(result => {
        document.getElementById("resMsg").innerText = "Reservation successful!";
        loadRooms(); // refresh rooms after booking
    })
    .catch(error => {
        console.error(error);
        document.getElementById("resMsg").innerText = "Reservation failed.";
    });
}