const shareBtn = document.getElementById('shareBtn');
const joinBtn = document.getElementById('joinBtn');
const roomCodeInput = document.getElementById('roomCode');
const videoPlayer = document.getElementById('remoteVideo');

let localStream;
let peerConnection;
// ვუკავშირდებით პითონის სერვერს
const ws = new WebSocket('ws://localhost:8765'); 

const configuration = {
    'iceServers': [{'urls': 'stun:stun.l.google.com:19302'}]
};

// როცა სერვერიდან (მეორე კომპიუტერიდან) მესიჯი მოდის
ws.onmessage = async (event) => {
    const message = JSON.parse(event.data);

    if (message.action === 'offer') {
        // ვიღებთ შეთავაზებას და ვპასუხობთ
        await createPeerConnection();
        await peerConnection.setRemoteDescription(new RTCSessionDescription(message.offer));
        const answer = await peerConnection.createAnswer();
        await peerConnection.setLocalDescription(answer);
        ws.send(JSON.stringify({ action: 'answer', answer: answer }));
    } 
    else if (message.action === 'answer') {
        // ვიღებთ პასუხს
        await peerConnection.setRemoteDescription(new RTCSessionDescription(message.answer));
    } 
    else if (message.action === 'candidate') {
        // ვამატებთ ქსელის მარშრუტს
        await peerConnection.addIceCandidate(new RTCIceCandidate(message.candidate));
    }
};

async function createPeerConnection() {
    peerConnection = new RTCPeerConnection(configuration);

    peerConnection.onicecandidate = event => {
        if (event.candidate) {
            ws.send(JSON.stringify({ action: 'candidate', candidate: event.candidate }));
        }
    };

    peerConnection.ontrack = event => {
        // მეორე მომხმარებლის ეკრანის ჩვენება ჩვენს ვიდეო პლეერში
        videoPlayer.srcObject = event.streams[0]; 
    };

    if (localStream) {
        localStream.getTracks().forEach(track => peerConnection.addTrack(track, localStream));
    }
}

// 1. ჯერ შევდივართ ოთახში
joinBtn.addEventListener('click', () => {
    const code = roomCodeInput.value;
    if(code.length >= 6) {
        ws.send(JSON.stringify({ action: 'join', room: code }));
        joinBtn.innerText = "ოთახში ხართ";
        joinBtn.classList.replace('secondary', 'primary');
    } else {
        alert("შეიყვანეთ მინიმუმ 6-ნიშნა კოდი");
    }
});

// 2. მერე ვაზიარებთ ეკრანს
shareBtn.addEventListener('click', async () => {
    const code = roomCodeInput.value;
    if(code.length < 6) {
        return alert("ჯერ შეიყვანეთ კოდი და დააჭირეთ 'დაკავშირება'-ს");
    }

    localStream = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: false });
    await createPeerConnection();

    const offer = await peerConnection.createOffer();
    await peerConnection.setLocalDescription(offer);
    ws.send(JSON.stringify({ action: 'offer', offer: offer }));

    shareBtn.innerText = "ეკრანი ზიარდება...";
});