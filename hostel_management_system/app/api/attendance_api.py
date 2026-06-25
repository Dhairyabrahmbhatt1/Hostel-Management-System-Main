from flask import Blueprint, request, jsonify, g
from datetime import date, datetime

from app.models.attendance_model import AttendanceModel
from app.services.attendance_service import AttendanceService
from app.api.middleware import require_jwt, require_roles, api_response

attendance_api_bp = Blueprint('attendance_api', __name__)


def _parse_date(s):
    try:
        return datetime.strptime(s, '%Y-%m-%d').date()
    except Exception:
        return date.today()


def _serialize_rows(rows):
    """Convert date/datetime objects to ISO strings in a list of dicts."""
    for row in rows:
        for k in ('date', 'check_in_time', 'check_out_time', 'created_at', 'updated_at', 'expires_at'):
            if k in row and hasattr(row.get(k), 'isoformat'):
                row[k] = row[k].isoformat()
    return rows


# ─────────────────────────────────────────────────────────────────────────────
#  GET  /api/attendance  – list records  (warden/admin)
# ─────────────────────────────────────────────────────────────────────────────
@attendance_api_bp.route('', methods=['GET'])
@require_jwt
def get_attendance():
    filter_date = request.args.get('date')
    status      = request.args.get('status')
    limit       = int(request.args.get('limit', 200))
    offset      = int(request.args.get('offset', 0))
    fd = _parse_date(filter_date) if filter_date else None
    rows = AttendanceModel.get_all(fd, status, limit, offset)
    return api_response(data=_serialize_rows(rows), total=len(rows))


# ─────────────────────────────────────────────────────────────────────────────
#  GET  /api/attendance/students  – all students + today's attendance status
# ─────────────────────────────────────────────────────────────────────────────
@attendance_api_bp.route('/students', methods=['GET'])
@require_jwt
@require_roles('warden', 'admin')
def get_students_for_date():
    d = request.args.get('date')
    target_date = _parse_date(d) if d else date.today()
    rows = AttendanceModel.get_all_students_for_date(target_date)
    return jsonify({'data': _serialize_rows(rows), 'date': str(target_date)}), 200


# ─────────────────────────────────────────────────────────────────────────────
#  GET  /api/attendance/student/<id>  – student's attendance history
# ─────────────────────────────────────────────────────────────────────────────
@attendance_api_bp.route('/student/<int:student_id>', methods=['GET'])
@require_jwt
def get_student_attendance(student_id):
    user = g.current_user
    # Students can only view their own
    if user.get('role') == 'student':
        from app.database.db_connection import db
        me = db.execute_one(
            "SELECT student_id FROM students WHERE user_id=%s",
            (user.get('id'),)
        )
        if not me or me['student_id'] != student_id:
            return api_response(message='Forbidden', status=403)
    result = AttendanceService.student_history(student_id)
    _serialize_rows(result.get('records', []))
    return jsonify(result), 200


# ─────────────────────────────────────────────────────────────────────────────
#  GET  /api/attendance/me  – logged-in student's own attendance
# ─────────────────────────────────────────────────────────────────────────────
@attendance_api_bp.route('/me', methods=['GET'])
@require_jwt
def get_my_attendance():
    from app.database.db_connection import db
    user = g.current_user
    me = db.execute_one(
        "SELECT student_id FROM students WHERE user_id=%s",
        (user.get('id'),)
    )
    if not me:
        return api_response(message='Student profile not found', status=404)
    result = AttendanceService.student_history(me['student_id'])
    _serialize_rows(result.get('records', []))
    return jsonify(result), 200


# ─────────────────────────────────────────────────────────────────────────────
#  POST /api/attendance/mark  – single or bulk mark  (warden/admin)
# ─────────────────────────────────────────────────────────────────────────────
@attendance_api_bp.route('/mark', methods=['POST'])
@require_jwt
@require_roles('warden', 'admin')
def mark_attendance():
    body        = request.get_json(force=True) or {}
    target_date = _parse_date(body.get('date', ''))
    marked_by   = g.current_user.get('id')

    # Bulk
    if 'records' in body:
        records = body['records']
        if not isinstance(records, list) or not records:
            return api_response(message='records must be a non-empty list', status=400)
        AttendanceService.mark_bulk(records, target_date, marked_by)
        return api_response(message=f'{len(records)} records marked', date=str(target_date))

    # Single
    student_id = body.get('student_id')
    status     = body.get('status', 'present')
    method     = body.get('method', 'manual')
    remarks    = body.get('remarks')
    if not student_id:
        return api_response(message='student_id required', status=400)
    if status not in ('present', 'absent', 'late', 'leave'):
        return api_response(message='Invalid status', status=400)
    AttendanceService.mark_single(int(student_id), target_date, status, method,
                                  remarks=remarks, marked_by=marked_by)
    return api_response(message='Attendance marked', date=str(target_date))


# ─────────────────────────────────────────────────────────────────────────────
#  PATCH /api/attendance/<id>/override  – override a record  (warden/admin)
# ─────────────────────────────────────────────────────────────────────────────
@attendance_api_bp.route('/<int:attendance_id>/override', methods=['PATCH'])
@require_jwt
@require_roles('warden', 'admin')
def override_attendance(attendance_id):
    body    = request.get_json(force=True) or {}
    status  = body.get('status')
    remarks = body.get('remarks')
    if status not in ('present', 'absent', 'late', 'leave'):
        return api_response(message='Invalid status', status=400)
    AttendanceService.override(attendance_id, status, remarks,
                               marked_by=g.current_user.get('id'))
    return api_response(message='Attendance overridden')


# ─────────────────────────────────────────────────────────────────────────────
#  GET  /api/attendance/summary  – dashboard summary
# ─────────────────────────────────────────────────────────────────────────────
@attendance_api_bp.route('/summary', methods=['GET'])
@require_jwt
def attendance_summary():
    d = request.args.get('date')
    target_date = _parse_date(d) if d else date.today()
    summary = AttendanceService.dashboard_summary(target_date)
    return jsonify(summary), 200


# ─────────────────────────────────────────────────────────────────────────────
#  GET  /api/attendance/trends  – weekly/monthly trends
# ─────────────────────────────────────────────────────────────────────────────
@attendance_api_bp.route('/trends', methods=['GET'])
@require_jwt
def attendance_trends():
    period = request.args.get('period', 'weekly')
    data = AttendanceService.monthly_trend() if period == 'monthly' else AttendanceService.weekly_trend()
    return jsonify({'period': period, 'data': _serialize_rows(data)}), 200


# ─────────────────────────────────────────────────────────────────────────────
#  GET  /api/attendance/absentees  – top absentees
# ─────────────────────────────────────────────────────────────────────────────
@attendance_api_bp.route('/absentees', methods=['GET'])
@require_jwt
def top_absentees():
    limit = int(request.args.get('limit', 10))
    data  = AttendanceService.top_absentees(limit)
    return api_response(data=data)


# ─────────────────────────────────────────────────────────────────────────────
#  POST /api/attendance/qr/generate  – generate QR token  (warden)
# ─────────────────────────────────────────────────────────────────────────────
@attendance_api_bp.route('/qr/generate', methods=['POST'])
@require_jwt
@require_roles('warden', 'admin')
def generate_qr():
    body    = request.get_json(force=True) or {}
    minutes = int(body.get('validity_minutes', 5))
    result  = AttendanceService.generate_qr(
        created_by=g.current_user.get('id'),
        validity_minutes=minutes
    )
    return jsonify(result), 201


# ─────────────────────────────────────────────────────────────────────────────
#  POST /api/attendance/qr/redeem  – student scans QR
# ─────────────────────────────────────────────────────────────────────────────
@attendance_api_bp.route('/qr/redeem', methods=['POST'])
@require_jwt
def redeem_qr():
    from app.database.db_connection import db
    body  = request.get_json(force=True) or {}
    token = body.get('token')
    if not token:
        return api_response(message='token required', status=400)
    me = db.execute_one(
        "SELECT student_id FROM students WHERE user_id=%s",
        (g.current_user.get('id'),)
    )
    if not me:
        return api_response(message='Student profile not found', status=404)
    try:
        result = AttendanceService.redeem_qr(token, me['student_id'])
    except ValueError as e:
        return api_response(message=str(e), status=400)
    return jsonify(result), 200


# ─────────────────────────────────────────────────────────────────────────────
#  POST /api/attendance/auto-absent  – run auto-absent for a date
# ─────────────────────────────────────────────────────────────────────────────
@attendance_api_bp.route('/auto-absent', methods=['POST'])
@require_jwt
@require_roles('warden', 'admin')
def auto_absent():
    body = request.get_json(force=True) or {}
    d = body.get('date')
    target_date = _parse_date(d) if d else date.today()
    AttendanceService.auto_mark_absent(target_date)
    return api_response(message=f'Auto-absent run for {target_date}')
