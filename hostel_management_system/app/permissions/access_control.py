from functools import wraps
from app.permissions.roles import get_permissions
from app.exceptions.auth_exceptions import AuthorizationError


def has_permission(role: str, action: str) -> bool:
    return action in get_permissions(role)


def require_permission(action: str):
    """Decorator for controller methods that need a specific permission."""
    def decorator(func):
        @wraps(func)
        def wrapper(self, *args, **kwargs):
            role = getattr(self, "current_role", None)
            if not role or not has_permission(role, action):
                raise AuthorizationError(
                    f"Role '{role}' is not allowed to perform '{action}'"
                )
            return func(self, *args, **kwargs)
        return wrapper
    return decorator
