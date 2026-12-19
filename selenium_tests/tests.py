import os
import time
import pytest
from selenium import webdriver
from selenium.webdriver.common.by import By
from selenium.webdriver.support.ui import WebDriverWait, Select
from selenium.webdriver.support import expected_conditions as EC
from selenium.common.exceptions import TimeoutException, NoSuchElementException

BASE_URL = os.getenv("APP_URL", "http://localhost:5173")
UNIQUE_TAG = str(int(time.time()))

DRIVER_EMAIL = f"driver_{UNIQUE_TAG}@cuilahore.edu.pk"
PASSENGER_EMAIL = f"passenger_{UNIQUE_TAG}@cuilahore.edu.pk"
PASSWORD = "TestPassword123!"

from pathlib import Path

SHOTS_DIR = Path(__file__).parent / "screenshots"
SHOTS_DIR.mkdir(exist_ok=True)

def take_shot(driver, name):
    driver.save_screenshot(str(SHOTS_DIR / f"{name}.png"))

@pytest.fixture(scope="module")
def driver():
    options = webdriver.ChromeOptions()
    # options.add_argument("--headless=new")
    options.add_argument("--start-maximized")

    drv = webdriver.Chrome(options=options)
    drv.implicitly_wait(3)
    yield drv
    drv.quit()


def wait_for_text(driver, text, timeout=10):
    WebDriverWait(driver, timeout).until(
        lambda d: text.lower() in d.page_source.lower()
    )


def safe_click(driver, locator_or_element, timeout=10):
    if isinstance(locator_or_element, tuple):
        el = WebDriverWait(driver, timeout).until(
            EC.element_to_be_clickable(locator_or_element)
        )
    else:
        el = locator_or_element

    driver.execute_script("arguments[0].scrollIntoView({block: 'center'});", el)
    time.sleep(0.2)
    try:
        el.click()
    except Exception:
        driver.execute_script("arguments[0].click();", el)


def find_field(driver, names, timeout=10):
    """Find an input/select/textarea by name, id, placeholder, or aria-label."""
    if isinstance(names, str):
        names = [names]

    def _locate(d):
        for key in names:
            key_lower = key.lower()
            xpaths = [
                f"//input[translate(@name, 'ABCDEFGHIJKLMNOPQRSTUVWXYZ', 'abcdefghijklmnopqrstuvwxyz')='{key_lower}']",
                f"//select[translate(@name, 'ABCDEFGHIJKLMNOPQRSTUVWXYZ', 'abcdefghijklmnopqrstuvwxyz')='{key_lower}']",
                f"//textarea[translate(@name, 'ABCDEFGHIJKLMNOPQRSTUVWXYZ', 'abcdefghijklmnopqrstuvwxyz')='{key_lower}']",
                f"//input[translate(@id, 'ABCDEFGHIJKLMNOPQRSTUVWXYZ', 'abcdefghijklmnopqrstuvwxyz')='{key_lower}']",
                f"//select[translate(@id, 'ABCDEFGHIJKLMNOPQRSTUVWXYZ', 'abcdefghijklmnopqrstuvwxyz')='{key_lower}']",
                f"//input[contains(translate(@placeholder, 'ABCDEFGHIJKLMNOPQRSTUVWXYZ', 'abcdefghijklmnopqrstuvwxyz'), '{key_lower}')]",
                f"//input[contains(translate(@aria-label, 'ABCDEFGHIJKLMNOPQRSTUVWXYZ', 'abcdefghijklmnopqrstuvwxyz'), '{key_lower}')]",
            ]
            for xp in xpaths:
                matches = d.find_elements(By.XPATH, xp)
                for m in matches:
                    if m.is_displayed():
                        return m
        return False

    return WebDriverWait(driver, timeout).until(_locate)


def fill_field(driver, names, value, clear=True):
    el = find_field(driver, names)
    driver.execute_script("arguments[0].scrollIntoView({block: 'center'});", el)
    if clear:
        try:
            el.clear()
        except Exception:
            pass
    el.send_keys(str(value))
    return el


def click_if_present(driver, texts):
    if isinstance(texts, str):
        texts = [texts]
    for txt in texts:
        t = txt.lower()
        elems = driver.find_elements(
            By.XPATH,
            f"//button[contains(translate(., 'ABCDEFGHIJKLMNOPQRSTUVWXYZ', 'abcdefghijklmnopqrstuvwxyz'), '{t}')] | "
            f"//a[contains(translate(., 'ABCDEFGHIJKLMNOPQRSTUVWXYZ', 'abcdefghijklmnopqrstuvwxyz'), '{t}')]",
        )
        for el in elems:
            if el.is_displayed() and el.is_enabled():
                safe_click(driver, el)
                return True
    return False


def register_user(driver, name, email, role, user_id, contact):
    driver.get(f"{BASE_URL}/register")
    fill_field(driver, ["name", "fullName", "full name"], name)
    fill_field(driver, ["universityEmail", "email", "university email"], email)
    fill_field(driver, ["studentOrStaffId", "studentId", "id", "student id", "staff id"], user_id)
    fill_field(driver, ["contact", "phone", "mobile"], contact)
    fill_field(driver, ["password"], PASSWORD)

    try:
        role_el = find_field(driver, ["role"], timeout=4)
        Select(role_el).select_by_value(role)
    except (TimeoutException, NoSuchElementException):
        click_if_present(driver, [role])

    safe_click(driver, (By.CSS_SELECTOR, "button[type='submit']"))


def login_user(driver, email, password):
    driver.get(f"{BASE_URL}/login")
    fill_field(driver, ["universityEmail", "email", "university email"], email)
    fill_field(driver, ["password"], password)
    safe_click(driver, (By.CSS_SELECTOR, "button[type='submit']"))


def logout_if_possible(driver):
    if click_if_present(driver, ["logout", "log out", "sign out"]):
        time.sleep(0.5)


# TC-01: Invalid login validation
def test_01_invalid_login_shows_error(driver):
    login_user(driver, "invalid_user@cuilahore.edu.pk", "WrongPass123")
    wait_for_text(driver, "invalid")


# TC-02: Driver registration with university email & role
def test_02_driver_registration(driver):
    register_user(
        driver,
        name="Ali Driver",
        email=DRIVER_EMAIL,
        role="driver",
        user_id=f"SP24-BSE-{UNIQUE_TAG[-4:]}",
        contact="03001234567",
    )
    wait_for_text(driver, "dashboard")
    logout_if_possible(driver)


# TC-03: Driver login & dashboard load
def test_03_driver_login(driver):
    login_user(driver, DRIVER_EMAIL, PASSWORD)
    wait_for_text(driver, "dashboard")


# TC-04: Driver creates a ride to COMSATS Sahiwal
def test_04_create_ride(driver):
    click_if_present(driver, ["create ride", "publish ride", "post ride", "new ride"])

    fill_field(driver, ["pickupLocation", "pickup", "from", "starting location"], "Sahiwal City Chowk")
    fill_field(driver, ["destination", "to", "drop"], "COMSATS Sahiwal")
    fill_field(driver, ["departureDate", "date"], "2026-12-22")
    fill_field(driver, ["departureTime", "time"], "08:00")
    fill_field(driver, ["availableSeats", "seats"], "3")
    fill_field(driver, ["estimatedCost", "cost", "fare"], "200")

    clicked = click_if_present(driver, ["create ride", "publish ride", "submit"])
    if not clicked:
        safe_click(driver, (By.CSS_SELECTOR, "button[type='submit']"))

    wait_for_text(driver, "COMSATS Sahiwal")
    logout_if_possible(driver)


# TC-05: Passenger registration
def test_05_passenger_registration(driver):
    register_user(
        driver,
        name="Sara Passenger",
        email=PASSENGER_EMAIL,
        role="passenger",
        user_id=f"FA24-BSE-{UNIQUE_TAG[-4:]}",
        contact="03017654321",
    )
    wait_for_text(driver, "dashboard")


# TC-06: Passenger searches & matches rides
def test_06_search_matching_rides(driver):
    click_if_present(driver, ["search rides", "find rides", "rides"])
    fill_field(driver, ["searchDestination", "destination", "search", "to"], "COMSATS Sahiwal")
    clicked = click_if_present(driver, ["search", "find"])
    if not clicked:
        safe_click(driver, (By.CSS_SELECTOR, "button[type='submit']"))

    wait_for_text(driver, "Sahiwal City Chowk")


# TC-07: Passenger requests a seat
def test_07_request_seat(driver):
    req_btn = WebDriverWait(driver, 10).until(
        EC.presence_of_element_located(
            (By.XPATH, "//button[contains(translate(., 'REQUEST', 'request'), 'request')]")
        )
    )
    safe_click(driver, req_btn)
    wait_for_text(driver, "pending")
    logout_if_possible(driver)


# TC-08: Driver logs in and accepts passenger seat request
def test_08_driver_accepts_seat_request(driver):
    login_user(driver, DRIVER_EMAIL, PASSWORD)
    click_if_present(driver, ["requests", "incoming", "my rides"])
    wait_for_text(driver, "pending")

    accept_btn = WebDriverWait(driver, 10).until(
        EC.presence_of_element_located(
            (By.XPATH, "//button[contains(translate(., 'ACCEPT', 'accept'), 'accept')]")
        )
    )
    safe_click(driver, accept_btn)
    wait_for_text(driver, "accepted")