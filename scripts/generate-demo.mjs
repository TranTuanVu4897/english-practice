import fs from 'node:fs';
fs.mkdirSync('public/images',{recursive:true});
const shapes = {
apple:'<path d="M90 70q-50-25-55 30t55 56q50 8 55-49t-55-37" fill="#df6459"/><path d="M90 70q0-30 25-35" stroke="#526c38" stroke-width="10" fill="none"/>',
book:'<rect x="40" y="40" width="100" height="120" rx="10" fill="#547eae"/><path d="M50 50h80v100H50z" fill="#fff9e8"/><path d="M65 75h50M65 95h50M65 115h30" stroke="#a8c1c8" stroke-width="6"/>',
cat:'<path d="M50 75V35l35 25 35-25v40q35 70-35 75-70-5-35-75" fill="#dba56d"/><circle cx="68" cy="95" r="5"/><circle cx="108" cy="95" r="5"/><path d="M80 112h16l-8 9z" fill="#985650"/>',
chair:'<path d="M55 40h70v70H55z" fill="#bb865c"/><path d="M40 110h100v15H40zM50 125v35m80-35v35" stroke="#775e43" stroke-width="10"/>',
bicycle:'<circle cx="45" cy="120" r="30" fill="none" stroke="#54778a" stroke-width="8"/><circle cx="140" cy="120" r="30" fill="none" stroke="#54778a" stroke-width="8"/><path d="M45 120l30-55 35 55H45l55-55h25l15 55M65 62h25m25-10h20" fill="none" stroke="#dd875e" stroke-width="7"/>',
'school-bag':'<path d="M65 55q25-35 50 0M50 60h80v95H50z" fill="#b38b68"/><rect x="60" y="75" width="60" height="70" rx="10" fill="#e2af7a"/><rect x="70" y="105" width="40" height="25" rx="5" fill="#8b9b73"/>',
pencil:'<path d="M45 140l15-45 70-60 20 25-75 65z" fill="#e4b74f"/><path d="M45 140l30-15-15-30z" fill="#be9573"/>',
flower:'<path d="M90 100v60m0-25q-40-40-50-10 25 20 50 10" fill="#5f895b" stroke="#5f895b" stroke-width="6"/><g fill="#e2b45d"><ellipse cx="90" cy="70" rx="22" ry="40"/><ellipse cx="90" cy="70" rx="40" ry="22"/></g><circle cx="90" cy="70" r="18" fill="#9d7254"/>'};
const colors=['#f6d9ce','#e0e5f5','#f8e8b1','#e7d9cb','#d9ebe4','#e2def0','#ffe8c4','#e3eacb'];
Object.entries(shapes).forEach(([name,shape],i)=>fs.writeFileSync(`public/images/${name}.svg`,`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 180 180"><rect width="180" height="180" rx="30" fill="${colors[i]}"/>${shape}</svg>`));
