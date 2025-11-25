from flask import Flask, request, jsonify, render_template
from flask_sqlalchemy import SQLAlchemy
from flask_login import LoginManager, UserMixin, login_user, logout_user, login_required, current_user
from werkzeug.security import generate_password_hash, check_password_hash
from flask_cors import CORS
from flask_wtf import FlaskForm
from wtforms import StringField, FloatField, SubmitField
from wtforms.validators import DataRequired

app = Flask(__name__, static_folder='static', template_folder='templates')
CORS(app)  # Enable CORS
app.config['SECRET_KEY'] = 'your_secret_key'  # Change this to a random secret key
app.config['SQLALCHEMY_DATABASE_URI'] = 'sqlite:///db.sqlite'
app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False

db = SQLAlchemy(app)
login_manager = LoginManager(app)

class InfrastructureForm(FlaskForm):
    name = StringField('Name', validators=[DataRequired()])
    type = StringField('Type', validators=[DataRequired()])
    latitude = FloatField('Latitude', validators=[DataRequired()])
    longitude = FloatField('Longitude', validators=[DataRequired()])
    description = StringField('Description')
    submit = SubmitField('Submit')

class User(UserMixin, db.Model):
    id = db.Column(db.Integer, primary_key=True)
    username = db.Column(db.String(100), unique=True)
    password_hash = db.Column(db.String(128))

    def set_password(self, password):
        self.password_hash = generate_password_hash(password)

    def check_password(self, password):
        return check_password_hash(self.password_hash, password)

class Infrastructure(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(100), nullable=False)
    type = db.Column(db.String(50), nullable=False)
    latitude = db.Column(db.Float, nullable=False)
    longitude = db.Column(db.Float, nullable=False)
    description = db.Column(db.String(500), nullable=True)
    user_id = db.Column(db.Integer, db.ForeignKey('user.id'), nullable=False)

@login_manager.user_loader
def load_user(user_id):
    return User.query.get(int(user_id))

@app.route('/register', methods=['GET', 'POST'])
def register():
    if request.method == 'POST':
        data = request.get_json()
        username = data.get('username')
        password = data.get('password')

        if User.query.filter_by(username=username).first():
            return jsonify({'message': 'Username already exists'}), 400

        new_user = User(username=username)
        new_user.set_password(password)
        db.session.add(new_user)
        db.session.commit()

        return jsonify({'message': 'User registered successfully'}), 201
    return render_template('register.html')

@app.route('/login', methods=['GET', 'POST'])
def login():
    if request.method == 'POST':
        data = request.get_json()
        username = data.get('username')
        password = data.get('password')

        user = User.query.filter_by(username=username).first()

        if not user or not user.check_password(password):
            return jsonify({'message': 'Invalid username or password'}), 401

        login_user(user)
        return jsonify({'message': 'Logged in successfully'}), 200
    return render_template('login.html')

@app.route('/logout')
@login_required
def logout():
    logout_user()
    return jsonify({'message': 'Logged out successfully'}), 200

@app.route('/')
@login_required
def index():
    return "Hello from Flask!"

@app.route('/status')
def status():
    if current_user.is_authenticated:
        return jsonify({'logged_in': True, 'username': current_user.username})
    return jsonify({'logged_in': False})

@app.route('/infrastructure', methods=['POST'])
@login_required
def create_infrastructure():
    form = InfrastructureForm()
    if form.validate_on_submit():
        new_infrastructure = Infrastructure(
            name=form.name.data,
            type=form.type.data,
            latitude=form.latitude.data,
            longitude=form.longitude.data,
            description=form.description.data,
            user_id=current_user.id
        )
        db.session.add(new_infrastructure)
        db.session.commit()
        return jsonify({'message': 'Infrastructure created successfully'}), 201
    return jsonify({'errors': form.errors}), 400

@app.route('/infrastructure', methods=['GET'])
@login_required
def get_infrastructure():
    query = Infrastructure.query.filter_by(user_id=current_user.id)
    
    name_filter = request.args.get('name')
    if name_filter:
        query = query.filter(Infrastructure.name.ilike(f'%{name_filter}%'))
        
    type_filter = request.args.get('type')
    if type_filter:
        query = query.filter_by(type=type_filter)
        
    infrastructure_list = query.all()
    return jsonify([{'id': item.id, 'name': item.name, 'type': item.type, 'latitude': item.latitude, 'longitude': item.longitude, 'description': item.description} for item in infrastructure_list])

@app.route('/infrastructure/<int:id>', methods=['GET'])
@login_required
def get_infrastructure_item(id):
    item = Infrastructure.query.filter_by(id=id, user_id=current_user.id).first_or_404()
    return jsonify({'id': item.id, 'name': item.name, 'type': item.type, 'latitude': item.latitude, 'longitude': item.longitude, 'description': item.description})

@app.route('/infrastructure/<int:id>', methods=['PUT'])
@login_required
def update_infrastructure(id):
    item = Infrastructure.query.filter_by(id=id, user_id=current_user.id).first_or_404()
    form = InfrastructureForm()
    if form.validate_on_submit():
        item.name = form.name.data
        item.type = form.type.data
        item.latitude = form.latitude.data
        item.longitude = form.longitude.data
        item.description = form.description.data
        db.session.commit()
        return jsonify({'message': 'Infrastructure updated successfully'})
    return jsonify({'errors': form.errors}), 400

@app.route('/infrastructure/<int:id>', methods=['DELETE'])
@login_required
def delete_infrastructure(id):
    item = Infrastructure.query.filter_by(id=id, user_id=current_user.id).first_or_404()
    db.session.delete(item)
    db.session.commit()
    return jsonify({'message': 'Infrastructure deleted successfully'})

if __name__ == '__main__':
    with app.app_context():
        db.create_all()
    app.run(debug=True, host='0.0.0.0')