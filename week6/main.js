let activeNodes = {};

AFRAME.registerComponent('marker-node', {
    init: function () {
        this.el.addEventListener('markerFound', () => { 
            activeNodes[this.el.id] = this.el; 
        });
        this.el.addEventListener('markerLost', () => { 
            delete activeNodes[this.el.id]; 
        });
    }
});

AFRAME.registerComponent('polygon-solver', {
    init: function() {
        this.statsPanel = document.querySelector('#stats');

        this.linePool = [];
        this.textPool = [];
        
        this.p1 = new THREE.Vector3();
        this.p2 = new THREE.Vector3();
        this.v1 = new THREE.Vector3();
        this.v2 = new THREE.Vector3();
        this.cross = new THREE.Vector3();
        
        let material = new THREE.MeshBasicMaterial({color: 0xcccccc});
        let geometry = new THREE.CylinderGeometry(0.015, 0.015, 1, 12);
        
        geometry.applyMatrix4(new THREE.Matrix4().makeTranslation(0, 0.5, 0));
        geometry.applyMatrix4(new THREE.Matrix4().makeRotationX(Math.PI / 2));
        
        for (let i = 0; i < 10; i++) {
            let wrapper = document.createElement('a-entity');
            this.el.sceneEl.appendChild(wrapper);
            
            let mesh = new THREE.Mesh(geometry, material);
            wrapper.object3D.add(mesh);
            
            wrapper.setAttribute('visible', 'false');
            this.linePool.push({wrapper: wrapper, mesh: mesh});
        }

        for (let i = 0; i < 6; i++) {
            let txt = document.createElement('a-text');
            txt.setAttribute('align', 'center');
            txt.setAttribute('color', '#ffffff'); 
            txt.setAttribute('scale', '0.4 0.4 0.4');
            txt.setAttribute('visible', 'false');
            this.el.sceneEl.appendChild(txt);
            this.textPool.push(txt);
        }
    },
    
    tick: function() {
        let ids = Object.keys(activeNodes).sort();
        let nodes = ids.map(id => activeNodes[id]);
        
        this.linePool.forEach(l => l.wrapper.setAttribute('visible', 'false'));
        this.textPool.forEach(t => t.setAttribute('visible', 'false'));
        
        if (ids.length < 2) {
            if (this.statsPanel) this.statsPanel.innerHTML = "<b>Геометричний аналізатор</b><br>Очікування маркерів (A, B, C, D)...";
            return;
        }

        let lineIdx = 0;
        let statsText = "<b>Активні вершини:</b> " + ids.join(', ') + "<br><hr>";

        for (let i = 0; i < ids.length; i++) {
            for (let j = i + 1; j < ids.length; j++) {
                if (lineIdx < this.linePool.length) {
                    this.drawConnector(nodes[i], nodes[j], this.linePool[lineIdx]);
                    lineIdx++;
                }
            }
        }

        if (ids.length === 4) {
            let pts = ids.map(id => {
                let v = new THREE.Vector3();
                activeNodes[id].object3D.getWorldPosition(v);
                return { id: id, pos: v };
            });

            let center = new THREE.Vector3();
            pts.forEach(p => center.add(p.pos));
            center.divideScalar(4);

            pts.sort((a, b) => {
                let angleA = Math.atan2(a.pos.z - center.z, a.pos.x - center.x);
                let angleB = Math.atan2(b.pos.z - center.z, b.pos.x - center.x);
                return angleA - angleB;
            });

            let d0 = pts[0].pos.distanceTo(pts[1].pos);
            let d1 = pts[1].pos.distanceTo(pts[2].pos);
            let d2 = pts[2].pos.distanceTo(pts[3].pos);
            let d3 = pts[3].pos.distanceTo(pts[0].pos);
            let perimeter = d0 + d1 + d2 + d3;

            let orderStr = pts.map(p => p.id).join('');
            statsText += `<b>Контур чотирикутника:</b> ${orderStr}<br>`;
            statsText += `<b>Периметр:</b> <span>${perimeter.toFixed(3)} м</span><br><hr>`;
        }

        if (ids.length >= 3) {
            let textIdx = 0;
            statsText += "<b>Площі сформованих трикутників:</b><br>";
            
            for (let i = 0; i < ids.length; i++) {
                for (let j = i + 1; j < ids.length; j++) {
                    for (let k = j + 1; k < ids.length; k++) {
                        if (textIdx < this.textPool.length) {
                            let area = this.calculateArea(nodes[i], nodes[j], nodes[k], this.textPool[textIdx]);
                            statsText += `Δ${ids[i]}${ids[j]}${ids[k]}: <span>${area.toFixed(4)} м²</span><br>`;
                            textIdx++;
                        }
                    }
                }
            }
        }

        if (this.statsPanel) this.statsPanel.innerHTML = statsText;
    },

    drawConnector: function(n1, n2, poolObj) {
        n1.object3D.getWorldPosition(this.p1);
        n2.object3D.getWorldPosition(this.p2);
        
        let dist = this.p1.distanceTo(this.p2);
        poolObj.wrapper.object3D.position.copy(this.p1);
        poolObj.wrapper.object3D.lookAt(this.p2);
        
        poolObj.mesh.scale.set(1, 1, dist);
        poolObj.wrapper.setAttribute('visible', 'true');
    },

    calculateArea: function(n1, n2, n3, textEl) {
        let tp1 = new THREE.Vector3(), tp2 = new THREE.Vector3(), tp3 = new THREE.Vector3();
        n1.object3D.getWorldPosition(tp1);
        n2.object3D.getWorldPosition(tp2);
        n3.object3D.getWorldPosition(tp3);

        this.v1.subVectors(tp2, tp1);
        this.v2.subVectors(tp3, tp1);
        this.cross.crossVectors(this.v1, this.v2);
        let area = this.cross.length() * 0.5;

        let center = new THREE.Vector3().add(tp1).add(tp2).add(tp3).divideScalar(3);
        textEl.object3D.position.copy(center);
        
        let cameraEl = document.querySelector('[camera]');
        if (cameraEl) {
            let camPos = new THREE.Vector3();
            cameraEl.object3D.getWorldPosition(camPos);
            textEl.object3D.lookAt(camPos);
        }

        textEl.setAttribute('value', area.toFixed(3));
        textEl.setAttribute('visible', 'true');
        
        return area;
    }
});