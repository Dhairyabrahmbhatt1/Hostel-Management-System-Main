class AuthenticationError(Exception):
    pass

class AuthorizationError(Exception):
    pass

class UserNotFoundError(Exception):
    pass

class InvalidCredentialsError(AuthenticationError):
    pass
