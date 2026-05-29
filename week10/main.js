const video = document.getElementById('webcam');
const canvas = document.getElementById('visualizer');
const ctx = canvas.getContext('2d');
const statusMsg = document.getElementById('status-msg');

async function startStreaming() {
    const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: 640, height: 480 },
        audio: false
    });
    video.srcObject = stream;
    return new Promise((resolve) => {
        video.onloadedmetadata = () => resolve(video);
    });
}

function computeDistance(pt1, pt2) {
    return Math.sqrt(
        Math.pow(pt1[0] - pt2[0], 2) +
        Math.pow(pt1[1] - pt2[1], 2) +
        Math.pow(pt1[2] - pt2[2], 2)
    );
}

function createVector(pt1, pt2) {
    return { x: pt2[0] - pt1[0], y: pt2[1] - pt1[1], z: pt2[2] - pt1[2] };
}

function computeAngle(v1, v2) {
    const dotProduct = v1.x * v2.x + v1.y * v2.y + v1.z * v2.z;
    const mag1 = Math.sqrt(v1.x * v1.x + v1.y * v1.y + v1.z * v1.z);
    const mag2 = Math.sqrt(v2.x * v2.x + v2.y * v2.y + v2.z * v2.z);
    
    if (mag1 === 0 || mag2 === 0) return 0;
    
    let cosTheta = dotProduct / (mag1 * mag2);
    cosTheta = Math.max(-1, Math.min(1, cosTheta));
    
    return (Math.acos(cosTheta) * 180) / Math.PI;
}

function renderInterface(predictions) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    if (predictions.length === 0) return;

    const pts = predictions[0].landmarks;

    ctx.fillStyle = '#00ffcc';
    ctx.strokeStyle = '#00ffcc';
    ctx.lineWidth = 3;

    for (let i = 0; i < pts.length; i++) {
        ctx.beginPath();
        ctx.arc(pts[i][0], pts[i][1], 5, 0, 2 * Math.PI);
        ctx.fill();
    }

    const skeleton = [
        [0,1], [1,2], [2,3], [3,4],
        [0,5], [5,6], [6,7], [7,8],
        [0,9], [9,10], [10,11], [11,12],
        [0,13], [13,14], [14,15], [15,16],
        [0,17], [17,18], [18,19], [19,20]
    ];

    skeleton.forEach(([s, e]) => {
        ctx.beginPath();
        ctx.moveTo(pts[s][0], pts[s][1]);
        ctx.lineTo(pts[e][0], pts[e][1]);
        ctx.stroke();
    });

    const structures = {
        thumb: { mcp: pts[1], tip: pts[4] },
        index: { mcp: pts[5], tip: pts[8] },
        middle: { mcp: pts[9], tip: pts[12] },
        ring: { mcp: pts[13], tip: pts[16] },
        pinky: { mcp: pts[17], tip: pts[20] }
    };

    document.getElementById('len-thumb').innerText = computeDistance(structures.thumb.mcp, structures.thumb.tip).toFixed(1) + " px";
    document.getElementById('len-index').innerText = computeDistance(structures.index.mcp, structures.index.tip).toFixed(1) + " px";
    document.getElementById('len-middle').innerText = computeDistance(structures.middle.mcp, structures.middle.tip).toFixed(1) + " px";
    document.getElementById('len-ring').innerText = computeDistance(structures.ring.mcp, structures.ring.tip).toFixed(1) + " px";
    document.getElementById('len-pinky').innerText = computeDistance(structures.pinky.mcp, structures.pinky.tip).toFixed(1) + " px";

    const vectors = {
        thumb: createVector(structures.thumb.mcp, structures.thumb.tip),
        index: createVector(structures.index.mcp, structures.index.tip),
        middle: createVector(structures.middle.mcp, structures.middle.tip),
        ring: createVector(structures.ring.mcp, structures.ring.tip),
        pinky: createVector(structures.pinky.mcp, structures.pinky.tip)
    };

    document.getElementById('ang-thumb-index').innerText = computeAngle(vectors.thumb, vectors.index).toFixed(1) + "°";
    document.getElementById('ang-index-middle').innerText = computeAngle(vectors.index, vectors.middle).toFixed(1) + "°";
    document.getElementById('ang-middle-ring').innerText = computeAngle(vectors.middle, vectors.ring).toFixed(1) + "°";
    document.getElementById('ang-ring-pinky').innerText = computeAngle(vectors.ring, vectors.pinky).toFixed(1) + "°";
}

async function entrypoint() {
    await startStreaming();
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;

    const detector = await handpose.load();
    statusMsg.style.display = 'none';

    async function scan() {
        const predictions = await detector.estimateHands(video);
        renderInterface(predictions);
        requestAnimationFrame(scan);
    }
    scan();
}

entrypoint();