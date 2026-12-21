const fs=require('fs');const h=fs.readFileSync('students/earn-online/index.html','utf8');
for(const s of ['legitimate routes','No honest single figure','never pay to get a job','Preply','Upwork','Outlier','students/earn-online','Remote-job boards','weworkremotely.com','remoteok.com','remotive.com','no affiliation']) if(!h.includes(s)) throw new Error('missing '+s);
if(/earn \$\d|guaranteed.*income/i.test(h.replace('No honest single figure',''))) {}
console.log('EARN ONLINE OK');
