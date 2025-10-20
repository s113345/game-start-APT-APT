window.addEventListener('DOMContentLoaded', () => {
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x87ceeb); // Light blue sky

    const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.shadowMap.enabled = true; // Enable shadows
    document.body.appendChild(renderer.domElement);

    // Lighting
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
    scene.add(ambientLight);

    const directionalLight = new THREE.DirectionalLight(0xffffff, 0.8);
    directionalLight.position.set(20, 50, 20);
    directionalLight.castShadow = true;
    scene.add(directionalLight);

    // Function to create a car
    function createCar(color) {
        const car = new THREE.Group();

        const carMaterial = new THREE.MeshStandardMaterial({ color: color });

        const bodyGeometry = new THREE.BoxGeometry(1, 0.5, 2);
        const carBody = new THREE.Mesh(bodyGeometry, carMaterial);
        carBody.castShadow = true;
        car.add(carBody);

        const cabinGeometry = new THREE.BoxGeometry(0.8, 0.4, 1);
        const carCabin = new THREE.Mesh(cabinGeometry, carMaterial);
        carCabin.castShadow = true;
        carCabin.position.set(0, 0.45, -0.3);
        car.add(carCabin);

        const wheelGeometry = new THREE.CylinderGeometry(0.25, 0.25, 0.2, 32);
        wheelGeometry.rotateZ(Math.PI / 2); // Rotate wheels to be upright
        const wheelMaterial = new THREE.MeshStandardMaterial({ color: 0x111111 });

        const wheelPositions = [
            new THREE.Vector3(-0.6, -0.25, 0.7),
            new THREE.Vector3(0.6, -0.25, 0.7),
            new THREE.Vector3(-0.6, -0.25, -0.7),
            new THREE.Vector3(0.6, -0.25, -0.7)
        ];

        wheelPositions.forEach(pos => {
            const wheel = new THREE.Mesh(wheelGeometry, wheelMaterial);
            wheel.castShadow = true;
            wheel.position.copy(pos);
            car.add(wheel);
        });

        return car;
    }

    // Create player and NPC cars
    const car = createCar(0x0000ff); // Player car
    scene.add(car);

    const npc1 = createCar(0xff0000); // NPC car 1 (red)
    scene.add(npc1);

    const npc2 = createCar(0x00ff00); // NPC car 2 (green)
    scene.add(npc2);


    // --- Track & Ground ---

    // Create a large ground plane for the grass
    const groundGeometry = new THREE.PlaneGeometry(500, 500);
    const groundMaterial = new THREE.MeshStandardMaterial({ color: 0x006400 });
    const ground = new THREE.Mesh(groundGeometry, groundMaterial);
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    scene.add(ground);

    // Define the curve for the track path
    const trackCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0.1, 0),
        new THREE.Vector3(0, 0.1, -100),
        new THREE.Vector3(50, 0.1, -150),
        new THREE.Vector3(100, 0.1, -100),
        new THREE.Vector3(100, 0.1, 0),
        new THREE.Vector3(50, 0.1, 50),
        new THREE.Vector3(0, 0.1, 0),
    ], true); // The 'true' makes it a closed loop

    // Create the track geometry from the curve
    const trackGeometry = new THREE.TubeGeometry(trackCurve, 128, 5, 8, false);
    const trackMaterial = new THREE.MeshStandardMaterial({ color: 0x444444 });
    const track = new THREE.Mesh(trackGeometry, trackMaterial);
    track.receiveShadow = true;
    scene.add(track);

    // Position the car at the start of the track
    const startPosition = trackCurve.getPointAt(0);
    const startTangent = trackCurve.getTangentAt(0);
    car.position.copy(startPosition);
    car.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), startTangent);
    car.position.y = 0.4; // Lift car onto the track

    // --- Scenery ---

    function createTree() {
        const tree = new THREE.Group();

        const trunk = new THREE.Mesh(
            new THREE.CylinderGeometry(0.5, 0.5, 2),
            new THREE.MeshStandardMaterial({ color: 0x8B4513 }) // SaddleBrown
        );
        trunk.castShadow = true;
        trunk.position.y = 1;
        tree.add(trunk);

        const leaves = new THREE.Mesh(
            new THREE.ConeGeometry(2, 4, 8),
            new THREE.MeshStandardMaterial({ color: 0x228B22 }) // ForestGreen
        );
        leaves.castShadow = true;
        leaves.position.y = 3;
        tree.add(leaves);

        return tree;
    }

    function createHouse() {
        const house = new THREE.Group();

        const body = new THREE.Mesh(
            new THREE.BoxGeometry(3, 3, 4),
            new THREE.MeshStandardMaterial({ color: 0xFFE4C4 }) // Bisque
        );
        body.castShadow = true;
        body.position.y = 1.5;
        house.add(body);

        const roof = new THREE.Mesh(
            new THREE.ConeGeometry(3, 2, 4), // Pyramid shape
            new THREE.MeshStandardMaterial({ color: 0xA52A2A }) // Brown
        );
        roof.castShadow = true;
        roof.position.y = 3 + 1;
        roof.rotation.y = Math.PI / 4;
        house.add(roof);

        return house;
    }

    const sceneryPoints = trackCurve.getPoints(100);
    for (let i = 0; i < sceneryPoints.length; i += 5) { // Every 5 points
        const point = sceneryPoints[i];
        const tangent = trackCurve.getTangentAt(i / sceneryPoints.length);
        const perpendicular = new THREE.Vector3().crossVectors(tangent, new THREE.Vector3(0, 1, 0)).normalize();

        const side = Math.random() > 0.5 ? 1 : -1;
        const distance = Math.random() * 30 + 20; // 20 to 50 units away from track
        
        const sceneryPosition = point.clone().add(perpendicular.multiplyScalar(side * distance));
        sceneryPosition.y = 0;

        let sceneryObject;
        if (Math.random() > 0.3) {
            sceneryObject = createTree();
        } else {
            sceneryObject = createHouse();
            sceneryObject.rotation.y = Math.random() * Math.PI;
        }
        
        sceneryObject.position.copy(sceneryPosition);
        scene.add(sceneryObject);
    }

    // Attach the camera to the car for a solid third-person view.
    // The camera will now move and rotate automatically with the car.
    camera.position.set(0, 2.5, 6); // x, y, z relative to the car's center
    camera.lookAt(new THREE.Vector3(0, 0, 0));
    car.add(camera);


    // --- Game State & Controls ---
    const gameState = {
        started: false,
        npc1: { progress: 0.001, speed: 0.0005 + Math.random() * 0.0005 },
        npc2: { progress: 0.002, speed: 0.0005 + Math.random() * 0.0005 },
    };

    const keys = {
        ArrowUp: false,
        ArrowDown: false,
        ArrowLeft: false,
        ArrowRight: false,
    };

    const startScreen = document.getElementById('start-screen');

    document.addEventListener('keydown', (event) => {
        if (gameState.started && event.key in keys) {
            keys[event.key] = true;
        }
        
        if (!gameState.started && event.key === 'Enter') {
            gameState.started = true;
            startScreen.style.display = 'none';
        }
    });

    document.addEventListener('keyup', (event) => {
        if (event.key in keys) {
            keys[event.key] = false;
        }
    });

    // --- Game Loop ---
    let speed = 0;
    const maxSpeed = 0.3; // Increased speed slightly
    const acceleration = 0.01;
    const deceleration = 0.01;
    const turnSpeed = 0.05;

    function animate() {
    	requestAnimationFrame(animate);

        if (gameState.started) {
            // --- Player Car Movement ---
            speed = 0;
            if (keys.ArrowUp) {
                speed = maxSpeed;
            } else if (keys.ArrowDown) {
                speed = -maxSpeed / 2;
            }

            // --- Player Car Turning ---
            if (speed !== 0) {
                const turnDirection = keys.ArrowLeft ? 1 : (keys.ArrowRight ? -1 : 0);
                car.rotation.y += turnDirection * turnSpeed * (Math.abs(speed) / maxSpeed);
            }
            
            // --- Update Player Car Position ---
            car.translateZ(-speed); // FIX: Use negative speed to move forward

            // --- NPC Movement ---
            [
                { npc: npc1, state: gameState.npc1 },
                { npc: npc2, state: gameState.npc2 }
            ].forEach(({ npc, state }) => {
                state.progress += state.speed;
                if (state.progress > 1) state.progress -= 1; // Loop the progress

                const pos = trackCurve.getPointAt(state.progress);
                const tangent = trackCurve.getTangentAt(state.progress);

                npc.position.copy(pos);
                npc.position.y = 0.4;
                npc.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), tangent);
            });

            // --- Update Wheels (visual only) ---
            const playerWheels = car.children.filter(c => c.geometry.type === 'CylinderGeometry');
            playerWheels.forEach(wheel => {
                if (keys.ArrowLeft) wheel.rotation.y = 0.3;
                else if (keys.ArrowRight) wheel.rotation.y = -0.3;
                else wheel.rotation.y = 0;
                wheel.rotation.x -= speed * 5; // Visual spin
            });
        }


    	renderer.render(scene, camera);
    }

    animate();
});