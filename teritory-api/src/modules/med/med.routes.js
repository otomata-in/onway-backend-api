const express = require('express');
const router = express.Router();
const medCtrl = require('./med.controller');
const apptCtrl = require('./med.appointments.ctrl');
const svcCtrl = require('./med.services.ctrl');
const { authenticate, optionalAuthenticate } = require('../../middleware/authenticate');

// Discovery & Routes (static paths mounted BEFORE parameterized :id routes)
router.get('/clinics/nearby', optionalAuthenticate, medCtrl.getNearbyClinics);
router.get('/clinics/saved', authenticate, medCtrl.getSavedClinics);
router.get(['/route-eta', '/clinics/:id/route-eta'], optionalAuthenticate, medCtrl.getRouteEta);
router.get('/clinics/:id', optionalAuthenticate, medCtrl.getClinicDetail);
router.post('/clinics/:id/save', authenticate, medCtrl.toggleSaveClinic);

// Facility & Doctor Onboarding / Management
router.post('/facilities/register', authenticate, medCtrl.registerFacility);
router.get('/facilities/me', authenticate, medCtrl.getMyFacility);
router.patch('/facilities/me', authenticate, medCtrl.updateMyFacility);

router.post(['/doctors', '/facilities/me/doctors'], authenticate, medCtrl.addDoctor);
router.get('/doctors/:doctorId/slots', optionalAuthenticate, medCtrl.getDoctorSlots);
router.post('/doctors/:doctorId/waitlist', authenticate, apptCtrl.joinWaitlist);
router.put('/doctors/:id/schedules', authenticate, medCtrl.updateDoctorSchedules);
router.post('/doctors/:id/schedules', authenticate, medCtrl.updateDoctorSchedules);
router.patch('/doctors/:id/schedules', authenticate, medCtrl.updateDoctorSchedules);
router.post('/doctors/:id/overrides', authenticate, medCtrl.upsertDoctorOverride);

// Patient Appointments & Reviews
router.post('/appointments', authenticate, apptCtrl.createAppointment);
router.get('/appointments/my', authenticate, apptCtrl.getMyAppointments);
router.patch('/appointments/:id/cancel', authenticate, apptCtrl.cancelAppointment);
router.patch('/appointments/:id/reschedule', authenticate, apptCtrl.rescheduleAppointment);
router.post('/appointments/:id/review', authenticate, apptCtrl.submitClinicReview);

// Clinic / Pharmacy / Lab Desk Operations
router.get('/desk/appointments', authenticate, apptCtrl.getDeskAppointments);
router.post(['/desk/walk-in', '/desk/walk-ins'], authenticate, apptCtrl.issueWalkIn);
router.patch('/desk/appointments/:id/status', authenticate, apptCtrl.updateDeskAppointmentStatus);
router.post(['/desk/doctors/:id/next-token', '/desk/doctors/:id/advance-token'], authenticate, apptCtrl.advanceDoctorToken);
router.post('/desk/doctors/:id/delay', authenticate, apptCtrl.setDoctorDelay);
router.patch('/desk/doctors/:id/delay', authenticate, apptCtrl.setDoctorDelay);
router.get('/desk/orders', authenticate, svcCtrl.getDeskOrders);

// Diagnostics, Pharmacy Rx & Service Orders
router.get(['/labs/tests/search', '/labs/tests'], optionalAuthenticate, svcCtrl.searchLabTests);
router.post('/orders', authenticate, svcCtrl.createServiceOrder);
router.get('/orders/my', authenticate, svcCtrl.getMyServiceOrders);
router.patch(['/orders/:id/quote', '/desk/orders/:id'], authenticate, svcCtrl.quoteOrUpdateOrder);

// Family Profiles & Health Locker
router.get(['/family', '/family-members'], authenticate, svcCtrl.getFamilyMembers);
router.post(['/family', '/family-members'], authenticate, svcCtrl.upsertFamilyMember);
router.patch(['/family/:id', '/family-members/:id'], authenticate, svcCtrl.upsertFamilyMember);
router.delete(['/family/:id', '/family-members/:id'], authenticate, svcCtrl.deleteFamilyMember);
router.get(['/locker', '/health-locker'], authenticate, svcCtrl.getHealthLocker);

// Blood Donor & Blood SOS
router.put('/blood-donor/me', authenticate, svcCtrl.upsertBloodDonor);
router.post(['/blood-donor/me', '/blood/donor'], authenticate, svcCtrl.upsertBloodDonor);
router.patch('/blood-donor/me', authenticate, svcCtrl.upsertBloodDonor);
router.get(['/blood-donor/me', '/blood/donor/me'], authenticate, svcCtrl.getMyBloodDonor);
router.post(['/blood-sos', '/blood/sos'], authenticate, svcCtrl.createBloodSos);
router.get(['/blood-sos/nearby', '/blood/sos/nearby'], optionalAuthenticate, svcCtrl.getNearbyBloodSos);

module.exports = router;
