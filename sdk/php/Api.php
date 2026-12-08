<?php



 

class Api {
    
    public $api_url = 'http://localhost:3001/api/v1'; 

    
    public $api_key = ''; 

    public function __construct($api_key = '', $api_url = 'http://localhost:3001/api/v1') {
        if (!empty($api_key)) $this->api_key = $api_key;
        if (!empty($api_url)) $this->api_url = rtrim($api_url, '/');
    }

    

 
    public function add_order($data) { 
        $post = array_merge(array('key' => $this->api_key, 'action' => 'add'), $data);
        $result = $this->connect($post);
        return json_decode($result);
    }

    

 
    public function order($data) {
        return $this->add_order($data);
    }

    

 
    public function status($order_id) { 
        $result = $this->connect(array(
            'key'    => $this->api_key,
            'action' => 'status',
            'order'  => $order_id
        ));
        return json_decode($result);
    }

    

 
    public function multi_status($order_ids) { 
        $result = $this->connect(array(
            'key'        => $this->api_key,
            'action'     => 'status',
            'orders'     => implode(",", (array)$order_ids)
        ));
        return json_decode($result);
    }

    

 
    public function services() { 
        $result = $this->connect(array(
            'key'     => $this->api_key,
            'action'  => 'services',
        ));
        return json_decode($result);
    }

    

 
    public function balance() { 
        $result = $this->connect(array(
            'key'     => $this->api_key,
            'action'  => 'balance',
        ));
        return json_decode($result);
    }

    

 
    public function refill($order_id) {
        $result = $this->connect(array(
            'key'    => $this->api_key,
            'action' => 'refill',
            'order'  => $order_id
        ));
        return json_decode($result);
    }

    

 
    public function multiRefill($order_ids) {
        $result = $this->connect(array(
            'key'     => $this->api_key,
            'action'  => 'refill',
            'orders'  => implode(',', (array)$order_ids)
        ));
        return json_decode($result);
    }

    

 
    public function refillStatus($refill_id) {
        $result = $this->connect(array(
            'key'     => $this->api_key,
            'action'  => 'refill_status',
            'refill'  => $refill_id
        ));
        return json_decode($result);
    }

    

 
    public function multiRefillStatus($refill_ids) {
        $result = $this->connect(array(
            'key'     => $this->api_key,
            'action'  => 'refill_status',
            'refills' => implode(',', (array)$refill_ids)
        ));
        return json_decode($result);
    }

    

 
    public function cancel($order_ids) {
        $result = $this->connect(array(
            'key'     => $this->api_key,
            'action'  => 'cancel',
            'orders'  => implode(',', (array)$order_ids)
        ));
        return json_decode($result);
    }

    

 
    private function connect($post) {
        $_post = Array();

        if (is_array($post)) {
          foreach ($post as $name => $value) {
            $_post[] = $name.'='.urlencode($value);
          }
        }

        $url_complete = '';
        if (is_array($post)) {
          $url_complete = join('&', $_post);
        }
        $url = $this->api_url."?".$url_complete;

        $ch = curl_init($url);
        curl_setopt($ch, CURLOPT_RETURNTRANSFER, 1);
        curl_setopt($ch, CURLOPT_HEADER, 0);
        curl_setopt($ch, CURLOPT_FOLLOWLOCATION, true);
        curl_setopt($ch, CURLOPT_USERAGENT, 'BoostPanel-PhpAPI/1.0');
        $result = curl_exec($ch);
        if (curl_errno($ch) != 0 && empty($result)) {
          $result = false;
        }
        curl_close($ch);
        return $result;
    }
}
