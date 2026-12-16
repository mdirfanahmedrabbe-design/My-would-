# পরিবর্তন তালিকা

## v0.4.0
- Production intake-এ Story → Video ও Video → Recreation আলাদা workflow mode.
- Reference video file picker; browser থেকে duration/resolution metadata read করে।
- Video recreation-এর provisional shot cards তৈরি করে Studio timeline-এ পাঠায়।
- Job-কে `plan-only` হিসেবে চিহ্নিত করে; AI analysis/render সম্পন্ন বলে ভান করে না।
- Story-to-video এবং video-to-video-এর পূর্ণ agent pipeline ও backend requirements `AGENT-PIPELINE-BN.md`-এ নথিভুক্ত।

## v0.3.0
- Story থেকে sentence-based storyboard, scene editor, timeline ও JSON project import/export.

## গুরুত্বপূর্ণ
কোনো বাস্তব AI provider, vision/motion model, TTS, lip-sync engine, Blender render worker বা MP4 export backend এই source package-এ সংযুক্ত নেই।
